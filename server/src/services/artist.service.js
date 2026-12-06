/**
 * Artist Service
 *
 * Business logic layer for artist operations.
 * Computes real database metrics (`followersCount`, 30-day `monthlyListeners`,
 * and `totalPlays`) from `User.followedArtists`, `PlayHistory`, and `Song` records.
 */
const Artist = require("../../models/artist");
const Album = require("../../models/album");
const Song = require("../../models/song");
const User = require("../../models/user");
const PlayHistory = require("../../models/playHistory");

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

class ArtistService {
  /**
   * Create a new artist
   * @param {Object} data - Artist data
   * @returns {Promise<Object>} Created artist
   */
  async create(data) {
    const newArtist = new Artist(data);
    return newArtist.save();
  }

  /**
   * Compute follower counts, 30-day unique monthly listeners, and total track plays
   * across a batch of artist documents using indexed MongoDB aggregations.
   */
  async enrichArtistsWithStats(artists) {
    if (!Array.isArray(artists) || artists.length === 0) return [];

    const since = new Date(Date.now() - THIRTY_DAYS_MS);
    const artistIds = artists.map((a) => a._id);
    const artistNames = artists.map((a) => a.name).filter(Boolean);

    const [followerRows, songRows, listenerRows] = await Promise.all([
      // 1. Real follower counts from User.followedArtists
      User.aggregate([
        { $match: { followedArtists: { $in: artistIds } } },
        { $unwind: "$followedArtists" },
        { $match: { followedArtists: { $in: artistIds } } },
        { $group: { _id: "$followedArtists", count: { $sum: 1 } } },
      ]),
      // 2. Real total track plays per artist (credited to every artist in `artists`)
      Song.find({
        isPublic: true,
        $or: [
          { artists: { $in: artistIds } },
          { artistId: { $in: artistIds } },
          { artist: { $in: artistNames } },
        ],
      })
        .select("artists artistId artist playCount")
        .lean(),
      // 3. Real 30-day unique monthly listeners from PlayHistory (deduplicated per user+song in DB before lookup)
      PlayHistory.aggregate([
        { $match: { playedAt: { $gte: since } } },
        {
          $group: {
            _id: { user: "$user", song: "$song" },
            artistIds: { $first: "$artistIds" },
            artistId: { $first: "$artistId" },
            artistNames: { $first: "$artistNames" },
          },
        },
        {
          $lookup: {
            from: "songs",
            localField: "_id.song",
            foreignField: "_id",
            pipeline: [{ $project: { artists: 1, artistId: 1, artist: 1 } }],
            as: "songDoc",
          },
        },
        { $unwind: { path: "$songDoc", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            user: "$_id.user",
            resolvedArtistIds: {
              $cond: [
                { $gt: [{ $size: { $ifNull: ["$artistIds", []] } }, 0] },
                "$artistIds",
                {
                  $cond: [
                    { $gt: [{ $size: { $ifNull: ["$songDoc.artists", []] } }, 0] },
                    "$songDoc.artists",
                    {
                      $let: {
                        vars: {
                          singleId: { $ifNull: ["$artistId", "$songDoc.artistId"] },
                        },
                        in: {
                          $cond: [
                            { $ne: ["$$singleId", null] },
                            ["$$singleId"],
                            [],
                          ],
                        },
                      },
                    },
                  ],
                },
              ],
            },
            resolvedNames: {
              $cond: [
                { $gt: [{ $size: { $ifNull: ["$artistNames", []] } }, 0] },
                "$artistNames",
                { $ifNull: ["$songDoc.artist", []] },
              ],
            },
          },
        },
      ]),
    ]);

    const nameToArtistIds = new Map();
    for (const a of artists) {
      const key = (a.name || "").trim().toLowerCase();
      if (!key) continue;
      if (!nameToArtistIds.has(key)) nameToArtistIds.set(key, []);
      nameToArtistIds.get(key).push(a._id.toString());
    }

    const followerMap = new Map(
      followerRows.map((r) => [r._id.toString(), r.count]),
    );

    const playsMap = new Map();
    for (const song of songRows) {
      const matchedIds = new Set();
      if (Array.isArray(song.artists) && song.artists.length > 0) {
        for (const aId of song.artists) {
          if (aId) matchedIds.add(aId.toString());
        }
      }
      if (song.artistId) {
        matchedIds.add(song.artistId.toString());
      }
      if (matchedIds.size === 0 && Array.isArray(song.artist)) {
        for (const aName of song.artist) {
          const ids = nameToArtistIds.get(String(aName).trim().toLowerCase());
          if (ids) ids.forEach((id) => matchedIds.add(id));
        }
      }
      const count = song.playCount || 0;
      for (const aId of matchedIds) {
        playsMap.set(aId, (playsMap.get(aId) || 0) + count);
      }
    }

    const listenerSets = new Map();
    for (const row of listenerRows) {
      if (!row.user) continue;
      const userStr = row.user.toString();
      const matchedIds = new Set();
      if (Array.isArray(row.resolvedArtistIds) && row.resolvedArtistIds.length > 0) {
        for (const aId of row.resolvedArtistIds) {
          if (aId) matchedIds.add(aId.toString());
        }
      } else if (Array.isArray(row.resolvedNames)) {
        for (const aName of row.resolvedNames) {
          const ids = nameToArtistIds.get(String(aName).trim().toLowerCase());
          if (ids) ids.forEach((id) => matchedIds.add(id));
        }
      }
      for (const aId of matchedIds) {
        if (!listenerSets.has(aId)) listenerSets.set(aId, new Set());
        listenerSets.get(aId).add(userStr);
      }
    }

    return artists.map((artist) => {
      const idStr = artist._id.toString();
      return {
        ...artist,
        followersCount: followerMap.get(idStr) || 0,
        monthlyListeners: listenerSets.get(idStr)?.size || 0,
        totalPlays: playsMap.get(idStr) || 0,
      };
    });
  }

  /**
   * Get all artists enriched with real DB metrics
   * @returns {Promise<Array|Object>} List or paginated result of artists
   */
  async getAll({ page, limit, sort } = {}) {
    const projection =
      "name imageURL twitter instagram description spotifyId verified createdAt";

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
      const skip = (pageNum - 1) * limitNum;

      const [rawArtists, total] = await Promise.all([
        Artist.find()
          .select(projection)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Artist.countDocuments(),
      ]);

      const data = await this.enrichArtistsWithStats(rawArtists);
      if (sort === "popularity") {
        data.sort(
          (a, b) =>
            b.totalPlays - a.totalPlays ||
            b.followersCount - a.followersCount,
        );
      }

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

    const rawArtists = await Artist.find()
      .select(projection)
      .sort({ createdAt: -1 })
      .lean();
    const enriched = await this.enrichArtistsWithStats(rawArtists);

    if (sort === "popularity") {
      enriched.sort(
        (a, b) =>
          b.totalPlays - a.totalPlays || b.followersCount - a.followersCount,
      );
    }

    return enriched;
  }

  /**
   * Get artist by ID enriched with real DB metrics (`followersCount`, `monthlyListeners`, `totalPlays`)
   * @param {string} id - Artist ID
   * @returns {Promise<Object|null>} Artist
   */
  async getById(id) {
    const artist = await Artist.findById(id).lean();
    if (!artist) return null;

    const [enriched] = await this.enrichArtistsWithStats([artist]);
    return enriched;
  }

  /**
   * Update artist
   * @param {string} id - Artist ID
   * @param {Object} data - Update data
   * @returns {Promise<Object|null>} Updated artist
   */
  async update(id, data) {
    const oldArtist = await Artist.findById(id).lean();
    if (!oldArtist) return null;

    const cleanUpdates = {};
    for (const [key, value] of Object.entries(data || {})) {
      if (value !== undefined) cleanUpdates[key] = value;
    }

    const oldName = oldArtist.name;
    const { name } = cleanUpdates;

    const updatedArtist =
      Object.keys(cleanUpdates).length > 0
        ? await Artist.findByIdAndUpdate(
            id,
            { $set: cleanUpdates },
            {
              returnDocument: "after",
              runValidators: true,
            },
          ).lean()
        : oldArtist;

    if (name && oldName !== name) {
      const affectedSongs = await Song.find({
        $or: [{ artists: id }, { artistId: id }, { artist: oldName }],
      })
        .select("_id artists artist")
        .lean();

      const bulkOps = [];
      for (const s of affectedSongs) {
        const idx = Array.isArray(s.artists)
          ? s.artists.findIndex((aId) => String(aId) === String(id))
          : -1;
        const nextNames = Array.isArray(s.artist) ? [...s.artist] : [];
        if (idx >= 0) {
          nextNames[idx] = name;
        } else {
          const nameIdx = nextNames.findIndex((n) => n === oldName);
          if (nameIdx >= 0) nextNames[nameIdx] = name;
        }
        if (nextNames.length > 0) {
          bulkOps.push({
            updateOne: {
              filter: { _id: s._id },
              update: { $set: { artist: nextNames } },
            },
          });
        }
      }

      await Promise.all([
        ...(bulkOps.length > 0 ? [Song.bulkWrite(bulkOps)] : []),
        Album.updateMany(
          { $or: [{ artistId: id }, { artist: oldName }] },
          { $set: { artist: name, artistId: id } },
        ),
      ]);
    }

    const [enriched] = await this.enrichArtistsWithStats([updatedArtist]);
    return enriched;
  }

  /**
   * Delete artist
   * @param {string} id - Artist ID
   * @returns {Promise<Object|null>} Deleted artist
   */
  async delete(id) {
    return Artist.findByIdAndDelete(id);
  }
}

module.exports = new ArtistService();
