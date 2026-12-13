/**
 * User Service
 *
 * Business logic layer for user operations.
 * Handles authentication, profile management, and user data.
 */
const mongoose = require("mongoose");
const { getFirebaseAuth } = require("../../config/firebase.config");
const User = require("../../models/user");
const Song = require("../../models/song");
const Artist = require("../../models/artist");
const PlayHistory = require("../../models/playHistory");
const songService = require("./song.service");

class UserService {
  /**
   * Idempotently sync or register a Google-authenticated user from a Firebase ID token.
   * Uses an atomic upsert (`$setOnInsert` + `$set`) so concurrent first-time logins
   * cannot collide with E11000 duplicate-key errors.
   * @param {string} token - Firebase ID token
   * @returns {Promise<{user: Object, isNew: boolean}>}
   */
  async syncFirebaseUser(token) {
    const firebaseAuth = getFirebaseAuth();
    const decodedToken = await firebaseAuth.verifyIdToken(token, true);

    const signInProvider = decodedToken.firebase?.sign_in_provider;
    if (signInProvider && signInProvider !== "google.com") {
      const err = new Error("Only Google sign-in is supported");
      err.code = "auth/unsupported-provider";
      throw err;
    }

    const firebaseUid = decodedToken.uid || decodedToken.user_id;
    const fallbackName =
      decodedToken.name ||
      (decodedToken.email ? decodedToken.email.split("@")[0] : "Listener");
    const authTime = String(
      decodedToken.auth_time || Math.floor(Date.now() / 1000),
    );

    const setOnInsert = {
      name: fallbackName,
      user_id: firebaseUid,
      imageURL: decodedToken.picture || "",
      role: "member",
      ...(!decodedToken.email && { email: "" }),
      ...(decodedToken.email_verified === undefined && {
        email_verified: false,
      }),
    };

    const setUpdates = {
      auth_time: authTime,
      ...(decodedToken.email && { email: decodedToken.email }),
      ...(decodedToken.email_verified !== undefined && {
        email_verified: Boolean(decodedToken.email_verified),
      }),
    };

    const result = await User.findOneAndUpdate(
      { user_id: firebaseUid },
      {
        $setOnInsert: setOnInsert,
        $set: setUpdates,
      },
      {
        upsert: true,
        returnDocument: "after",
        includeResultMetadata: true,
      },
    );

    let user = result.value;
    const isNew = !result.lastErrorObject?.updatedExisting;

    // Backfill missing name/image on legacy accounts without overwriting custom values
    if (
      user &&
      ((!user.name && fallbackName) || (!user.imageURL && decodedToken.picture))
    ) {
      user = await User.findByIdAndUpdate(
        user._id,
        {
          $set: {
            ...(!user.name && { name: fallbackName }),
            ...(!user.imageURL &&
              decodedToken.picture && { imageURL: decodedToken.picture }),
          },
        },
        { returnDocument: "after" },
      );
    }

    return { user, isNew };
  }

  // Alias preserved for backwards compatibility
  async login(token) {
    return this.syncFirebaseUser(token);
  }

  /**
   * Get all users (Admin only) with optional pagination
   * @param {Object} options - Optional { page, limit }
   * @returns {Promise<Array|Object>}
   */
  async getAll({ page, limit } = {}) {
    const projection =
      "name email imageURL role email_verified createdAt updatedAt";

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
      const skip = (pageNum - 1) * limitNum;

      const [data, total] = await Promise.all([
        User.find()
          .select(projection)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        User.countDocuments(),
      ]);

      return {
        data,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      };
    }

    return User.find().select(projection).sort({ createdAt: -1 }).lean();
  }

  /**
   * Update user role (Admin only)
   * @param {string} userId - User ID
   * @param {string} role - New role
   * @returns {Promise<Object|null>}
   */
  async updateRole(userId, role) {
    return User.findByIdAndUpdate(
      userId,
      { role },
      { returnDocument: "after" },
    );
  }

  /**
   * Delete user (Admin only)
   * @param {string} userId - User ID
   * @returns {Promise<Object|null>}
   */
  async delete(userId) {
    return User.findByIdAndDelete(userId);
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} data - Update data
   * @returns {Promise<Object|null>}
   */
  async updateProfile(userId, { name, email, imageURL }) {
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (imageURL !== undefined) updates.imageURL = imageURL;

    return User.findByIdAndUpdate(userId, updates, {
      returnDocument: "after",
      runValidators: true,
    });
  }

  /**
   * Atomically toggle a song in user's favourites (`likedSongs`) using a single
   * aggregation-pipeline update to prevent read-modify-write race conditions.
   * @param {string} userId - User ID
   * @param {string} songId - Song ID
   * @returns {Promise<{user: Object, action: string}>}
   */
  async toggleFavourite(userId, songId) {
    if (!mongoose.Types.ObjectId.isValid(songId)) {
      throw new Error("Invalid song ID");
    }
    const songExists = await Song.exists({ _id: songId });
    if (!songExists) {
      throw new Error("Song not found");
    }

    const songObjectId = new mongoose.Types.ObjectId(songId);
    const updatedUser = await User.findOneAndUpdate(
      { _id: userId },
      [
        {
          $set: {
            likedSongs: {
              $cond: [
                { $in: [songObjectId, { $ifNull: ["$likedSongs", []] }] },
                { $setDifference: [{ $ifNull: ["$likedSongs", []] }, [songObjectId]] },
                { $setUnion: [{ $ifNull: ["$likedSongs", []] }, [songObjectId]] },
              ],
            },
          },
        },
      ],
      { returnDocument: "after", updatePipeline: true },
    ).populate("likedSongs");

    if (!updatedUser) throw new Error("User not found");

    const nowLiked = (updatedUser.likedSongs || []).some(
      (entry) => String(entry?._id || entry) === String(songId),
    );

    return {
      user: updatedUser,
      action: nowLiked ? "added to" : "removed from",
    };
  }

  /**
   * Atomically toggle followed artist (`followedArtists`) using a single
   * aggregation-pipeline update to eliminate concurrent double-tap races.
   * @param {string} userId - User ID
   * @param {string} artistId - Artist ID
   * @returns {Promise<{user: Object, action: string}>}
   */
  async toggleFavouriteArtist(userId, artistId) {
    if (!mongoose.Types.ObjectId.isValid(artistId)) {
      throw new Error("Invalid artist ID");
    }
    const artistExists = await Artist.exists({ _id: artistId });
    if (!artistExists) {
      throw new Error("Artist not found");
    }

    const artistObjectId = new mongoose.Types.ObjectId(artistId);
    const updatedUser = await User.findOneAndUpdate(
      { _id: userId },
      [
        {
          $set: {
            followedArtists: {
              $cond: [
                { $in: [artistObjectId, { $ifNull: ["$followedArtists", []] }] },
                {
                  $setDifference: [
                    { $ifNull: ["$followedArtists", []] },
                    [artistObjectId],
                  ],
                },
                {
                  $setUnion: [
                    { $ifNull: ["$followedArtists", []] },
                    [artistObjectId],
                  ],
                },
              ],
            },
          },
        },
      ],
      { returnDocument: "after", updatePipeline: true },
    ).populate("followedArtists");

    if (!updatedUser) throw new Error("User not found");

    const nowFollowed = (updatedUser.followedArtists || []).some(
      (entry) => String(entry?._id || entry) === String(artistId),
    );

    return {
      user: updatedUser,
      action: nowFollowed ? "added to" : "removed from",
    };
  }

  /**
   * Get followed artists
   * @param {string} userId - User ID
   * @returns {Promise<Array>}
   */
  async getFavouriteArtists(userId) {
    const user = await User.findById(userId).populate("followedArtists");
    if (!user) throw new Error("User not found");
    return user.followedArtists || [];
  }

  /**
   * Get play history
   * @param {string} userId - User ID
   * @param {number} limit - Number of items
   * @returns {Promise<Array>}
   */
  async getHistory(userId, limit = 50) {
    const history = await PlayHistory.find({ user: userId })
      .sort({ playedAt: -1 })
      .limit(Math.min(limit, 100))
      .populate("song")
      .lean();

    const validEntries = history.filter((entry) => entry.song);
    if (validEntries.length === 0) return [];

    const hydratedSongs = await songService.hydrateSongs(
      validEntries.map((entry) => entry.song),
    );

    return validEntries.map((entry, idx) => ({
      ...entry,
      song: hydratedSongs[idx] || entry.song,
    }));
  }

  /**
   * Clear play history
   * @param {string} userId - User ID
   * @returns {Promise<void>}
   */
  async clearHistory(userId) {
    await PlayHistory.deleteMany({ user: userId });
  }

  /**
   * Read cross-device playback continuity state for a user, hydrating currentSong
   * and queue tracks in order.
   */
  async getPlaybackState(userId) {
    const user = await User.findById(userId).select("playbackState role").lean();
    if (!user) throw new Error("User not found");

    const state = user.playbackState || {};
    const rawQueueIds = Array.isArray(state.queue)
      ? state.queue.map((id) => String(id))
      : [];
    const currentSongId = state.currentSong ? String(state.currentSong) : null;
    const allIds = [...new Set([currentSongId, ...rawQueueIds].filter(Boolean))];

    const hydratedSongs =
      allIds.length > 0
        ? await songService.getByIds(allIds, { includePrivate: user.role === "admin" })
        : [];
    const songMap = new Map(hydratedSongs.map((s) => [String(s._id), s]));

    return {
      currentSong: currentSongId ? songMap.get(currentSongId) || null : null,
      queue: rawQueueIds.map((id) => songMap.get(id)).filter(Boolean),
      positionSeconds: state.positionSeconds || 0,
      isShuffling: Boolean(state.isShuffling),
      repeatMode: state.repeatMode || "off",
      deviceName: state.deviceName || "",
      updatedAt: state.updatedAt || null,
    };
  }

  /**
   * Persist cross-device playback continuity state atomically.
   */
  async updatePlaybackState(
    userId,
    {
      currentSongId = null,
      queueIds = [],
      positionSeconds = 0,
      isShuffling = false,
      repeatMode = "off",
      deviceName = "",
    },
  ) {
    const validQueue = (Array.isArray(queueIds) ? queueIds : [])
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const validCurrent =
      currentSongId && mongoose.Types.ObjectId.isValid(currentSongId)
        ? new mongoose.Types.ObjectId(currentSongId)
        : null;

    const updated = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          playbackState: {
            currentSong: validCurrent,
            queue: validQueue,
            positionSeconds: Math.max(0, Number(positionSeconds) || 0),
            isShuffling: Boolean(isShuffling),
            repeatMode,
            deviceName: String(deviceName || "").slice(0, 80),
            updatedAt: new Date(),
          },
        },
      },
      { returnDocument: "after" },
    )
      .select("playbackState")
      .lean();

    if (!updated) throw new Error("User not found");
    return this.getPlaybackState(userId);
  }

  /**
   * Get user by ID
   * @param {string} userId
   */
  async getById(userId) {
    return User.findById(userId);
  }
}

module.exports = new UserService();
