/**
 * Album Service
 *
 * Business logic layer for album operations.
 * Handles album management and cascading updates to songs.
 */
const mongoose = require("mongoose");
const Album = require("../../models/album");
const Artist = require("../../models/artist");
const Song = require("../../models/song");

class AlbumService {
  async resolveArtistLink(artistName, explicitArtistId) {
    if (explicitArtistId && mongoose.Types.ObjectId.isValid(explicitArtistId)) {
      const found = await Artist.findById(explicitArtistId).select("_id name").lean();
      if (found) {
        return { artistId: found._id, artist: artistName || found.name };
      }
    }
    if (artistName && String(artistName).trim()) {
      const escaped = String(artistName)
        .trim()
        .slice(0, 200)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const found = await Artist.findOne({
        name: { $regex: new RegExp(`^${escaped}$`, "i") },
      })
        .select("_id name")
        .lean();
      if (found) {
        return { artistId: found._id, artist: found.name };
      }
      return { artist: String(artistName).trim() };
    }
    return {};
  }

  /**
   * Create a new album
   * @param {Object} data - Album data
   * @returns {Promise<Object>} Created album
   */
  async create(data) {
    const artistLink = await this.resolveArtistLink(data.artist, data.artistId);
    const payload = {
      ...data,
      ...artistLink,
    };
    const newAlbum = new Album(payload);
    return newAlbum.save();
  }

  /**
   * Get all albums
   * @returns {Promise<Array>} List of albums
   */
  async getAll({ page, limit } = {}) {
    const projection =
      "name imageURL artist artistId description releaseYear createdAt updatedAt";
    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
      const skip = (pageNum - 1) * limitNum;

      const [data, total] = await Promise.all([
        Album.find()
          .select(projection)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Album.countDocuments(),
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

    return Album.find().select(projection).sort({ createdAt: -1 }).lean();
  }

  /**
   * Get album by ID
   * @param {string} id - Album ID
   * @returns {Promise<Object|null>} Album
   */
  async getById(id) {
    return Album.findById(id).lean();
  }

  /**
   * Update album
   * @param {string} id - Album ID
   * @param {Object} data - Update data
   * @returns {Promise<Object|null>} Updated album
   */
  async update(id, data) {
    const oldAlbum = await Album.findById(id).lean();
    if (!oldAlbum) return null;

    const cleanUpdates = {};
    for (const [key, value] of Object.entries(data || {})) {
      if (value !== undefined) cleanUpdates[key] = value;
    }

    if (cleanUpdates.artist !== undefined || cleanUpdates.artistId !== undefined) {
      if (cleanUpdates.artist === "" && !cleanUpdates.artistId) {
        cleanUpdates.artist = "";
        cleanUpdates.artistId = null;
      } else {
        const artistLink = await this.resolveArtistLink(
          cleanUpdates.artist,
          cleanUpdates.artistId,
        );
        if (artistLink.artist !== undefined) cleanUpdates.artist = artistLink.artist;
        if (artistLink.artistId !== undefined) {
          cleanUpdates.artistId = artistLink.artistId;
        }
      }
    }

    const oldName = oldAlbum.name;
    const { name } = cleanUpdates;

    const updatedAlbum =
      Object.keys(cleanUpdates).length > 0
        ? await Album.findByIdAndUpdate(
            id,
            { $set: cleanUpdates },
            {
              returnDocument: "after",
              runValidators: true,
            },
          ).lean()
        : oldAlbum;

    // Heal any legacy string-named song.album references into this album's ObjectId
    if (name && oldName !== name) {
      await Song.updateMany(
        { album: oldName },
        { $set: { album: updatedAlbum._id } },
      );
    }

    return updatedAlbum;
  }

  /**
   * Delete album
   * @param {string} id - Album ID
   * @returns {Promise<Object|null>} Deleted album
   */
  async delete(id) {
    return Album.findByIdAndDelete(id);
  }
}

module.exports = new AlbumService();
