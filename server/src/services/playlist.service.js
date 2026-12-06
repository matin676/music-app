/**
 * Playlist Service
 *
 * Business logic layer for playlist operations.
 * Handles playlist creation, management, and sharing.
 */
const mongoose = require("mongoose");
const { nanoid } = require("nanoid");
const Playlist = require("../../models/playlist");
const Song = require("../../models/song");

class PlaylistService {
  /**
   * Create a new playlist
   * @param {string} userId - Owner ID
   * @param {Object} data - Playlist data (name, description, etc.)
   * @returns {Promise<Object>} Created playlist
   */
  async create(
    userId,
    { name, imageURL, songs = [], isPublic = false, description = "" },
  ) {
    const newPlaylist = new Playlist({
      name,
      description,
      imageURL,
      songs: songs.map((songId) => ({
        songId,
        addedAt: Date.now(),
      })),
      user: userId,
      isPublic,
    });

    return newPlaylist.save();
  }

  /**
   * Get all playlists for a specific user
   * @param {string} userId - User ID
   * @returns {Promise<Array>} List of playlists
   */
  async getUserPlaylists(userId) {
    return Playlist.find({ user: userId }).sort({ createdAt: -1 }).lean();
  }

  /**
   * Get public playlists with pagination
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<{data: Array, pagination: Object}>}
   */
  async getPublicPlaylists(page = 1, limit = 20) {
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [playlists, total] = await Promise.all([
      Playlist.find({ isPublic: true })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Playlist.countDocuments({ isPublic: true }),
    ]);

    return {
      data: playlists,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Get a playlist by ID
   * @param {string} id - Playlist ID
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    return Playlist.findById(id)
      .populate({
        path: "songs.songId",
        populate: [
          { path: "artists", select: "name imageURL verified" },
          { path: "album", select: "name imageURL" },
        ],
      })
      .lean();
  }

  /**
   * Get a playlist by share ID
   * @param {string} shareId - Share ID
   * @returns {Promise<Object|null>}
   */
  async getByShareId(shareId) {
    return Playlist.findOne({ shareId })
      .populate({
        path: "songs.songId",
        populate: [
          { path: "artists", select: "name imageURL verified" },
          { path: "album", select: "name imageURL" },
        ],
      })
      .lean();
  }

  /**
   * Update a playlist (Owner only)
   * @param {string} id - Playlist ID
   * @param {string} userId - User ID for ownership check
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object|null>} Updated playlist or null if not found/unauthorized
   */
  async update(id, userId, updates) {
    return Playlist.findOneAndUpdate({ _id: id, user: userId }, updates, {
      returnDocument: "after",
    });
  }

  /**
   * Delete a playlist (Owner only)
   * @param {string} id - Playlist ID
   * @param {string} userId - User ID for ownership check
   * @returns {Promise<Object|null>} Deleted playlist or null
   */
  async delete(id, userId) {
    return Playlist.findOneAndDelete({ _id: id, user: userId });
  }

  /**
   * Atomically generate or retrieve share link (Owner only)
   * @param {string} id - Playlist ID
   * @param {string} userId - User ID
   * @returns {Promise<Object|null>} Playlist with shareId or null
   */
  async generateShareLink(id, userId) {
    const candidateId = nanoid(10);
    const assigned = await Playlist.findOneAndUpdate(
      {
        _id: id,
        user: userId,
        $or: [
          { shareId: { $exists: false } },
          { shareId: null },
          { shareId: "" },
        ],
      },
      { $set: { shareId: candidateId } },
      { returnDocument: "after" },
    )
      .select("shareId")
      .lean();

    const playlist =
      assigned ||
      (await Playlist.findOne({ _id: id, user: userId })
        .select("shareId")
        .lean());

    if (!playlist) return null;

    return {
      shareId: playlist.shareId,
      shareUrl: `/playlist/share/${playlist.shareId}`,
    };
  }

  /**
   * Revoke share link (Owner only)
   * @param {string} id - Playlist ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} Success status
   */
  async revokeShareLink(id, userId) {
    const result = await Playlist.updateOne(
      { _id: id, user: userId },
      { $unset: { shareId: "" } },
    );
    return result.modifiedCount > 0;
  }

  /**
   * Atomically add a song to playlist (Owner only, idempotent & race-safe)
   * @param {string} id - Playlist ID
   * @param {string} userId - User ID
   * @param {string} songId - Song ID
   * @returns {Promise<Object>} Result object { success, message, playlist? }
   */
  async addSong(id, userId, songId) {
    if (!mongoose.Types.ObjectId.isValid(songId)) {
      return { success: false, status: 400, message: "Invalid song ID" };
    }
    const songExists = await Song.exists({ _id: songId });
    if (!songExists) {
      return { success: false, status: 404, message: "Song not found" };
    }

    const songObjectId = new mongoose.Types.ObjectId(songId);
    const updated = await Playlist.findOneAndUpdate(
      {
        _id: id,
        user: userId,
        "songs.songId": { $ne: songObjectId },
      },
      {
        $push: {
          songs: { songId: songObjectId, addedAt: new Date() },
        },
      },
      { returnDocument: "after" },
    ).lean();

    if (updated) {
      return {
        success: true,
        message: "Song added to playlist",
        playlist: updated,
      };
    }

    const existing = await Playlist.findOne({ _id: id, user: userId }).lean();
    if (!existing) {
      return {
        success: false,
        status: 404,
        message: "Playlist not found or unauthorized",
      };
    }

    return {
      success: true,
      message: "Song already in playlist",
      playlist: existing,
    };
  }

  /**
   * Atomically remove song from playlist (Owner only)
   * @param {string} id - Playlist ID
   * @param {string} userId - User ID
   * @param {string} songId - Song ID
   * @returns {Promise<Object|null>} Updated playlist
   */
  async removeSong(id, userId, songId) {
    if (!mongoose.Types.ObjectId.isValid(songId)) return null;
    const songObjectId = new mongoose.Types.ObjectId(songId);
    return Playlist.findOneAndUpdate(
      { _id: id, user: userId },
      { $pull: { songs: { songId: songObjectId } } },
      { returnDocument: "after" },
    ).lean();
  }
}

module.exports = new PlaylistService();
