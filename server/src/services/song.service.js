/**
 * Song Service
 *
 * Business logic layer for song operations.
 * Separates concerns from routes by handling:
 * - Database queries
 * - Business rules
 * - Data transformations
 */
const mongoose = require("mongoose");
const Song = require("../../models/song");
const Album = require("../../models/album");
const Artist = require("../../models/artist");

const SONG_PROJECTION =
  "name imageURL songURL album artists artist artistId language genres category isPublic duration lyrics credits playCount mood createdAt updatedAt";

const escapeRegex = (str) =>
  String(str).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

class SongService {
  async hydrateSongs(songs) {
    if (!Array.isArray(songs) || songs.length === 0) return [];

    const albumIds = [
      ...new Set(
        songs
          .map((s) => s.album)
          .filter((a) => a && mongoose.Types.ObjectId.isValid(a))
          .map((a) => a.toString()),
      ),
    ];

    const artistIdSet = new Set();
    for (const s of songs) {
      if (Array.isArray(s.artists)) {
        for (const a of s.artists) {
          const id = typeof a === "object" && a !== null ? a._id : a;
          if (id && mongoose.Types.ObjectId.isValid(id)) {
            artistIdSet.add(id.toString());
          }
        }
      }
      if (s.artistId && mongoose.Types.ObjectId.isValid(s.artistId)) {
        artistIdSet.add(s.artistId.toString());
      }
    }

    const [albumDocs, artistDocs] = await Promise.all([
      albumIds.length > 0
        ? Album.find({ _id: { $in: albumIds } })
            .select("name imageURL artist releaseYear")
            .lean()
        : Promise.resolve([]),
      artistIdSet.size > 0
        ? Artist.find({ _id: { $in: Array.from(artistIdSet) } })
            .select("name imageURL verified")
            .lean()
        : Promise.resolve([]),
    ]);

    const albumMap = {};
    albumDocs.forEach((a) => {
      albumMap[a._id.toString()] = a;
    });

    const artistMap = {};
    artistDocs.forEach((a) => {
      artistMap[a._id.toString()] = a;
    });

    return songs.map((song) => {
      let normalizedAlbum = song.album || null;
      if (song.album) {
        const albumStr =
          typeof song.album === "object" && song.album._id
            ? song.album._id.toString()
            : song.album.toString();
        if (albumMap[albumStr]) {
          normalizedAlbum = albumMap[albumStr];
        } else if (typeof song.album === "object" && song.album.name) {
          normalizedAlbum = song.album;
        } else if (!mongoose.Types.ObjectId.isValid(song.album)) {
          normalizedAlbum = { name: song.album };
        } else {
          normalizedAlbum = null;
        }
      }

      const rawArtistsList = Array.isArray(song.artists) && song.artists.length > 0
        ? song.artists
        : song.artistId
          ? [song.artistId]
          : [];

      const populatedArtists = rawArtistsList
        .map((entry) => {
          if (typeof entry === "object" && entry !== null && entry.name) {
            return {
              _id: entry._id,
              name: entry.name,
              imageURL: entry.imageURL,
              verified: Boolean(entry.verified),
            };
          }
          const idStr = entry ? entry.toString() : "";
          return artistMap[idStr] || null;
        })
        .filter(Boolean);

      const syncedNames =
        populatedArtists.length > 0
          ? populatedArtists.map((a) => a.name)
          : Array.isArray(song.artist)
            ? song.artist
            : song.artist
              ? [String(song.artist)]
              : [];

      const rawGenres =
        Array.isArray(song.genres) && song.genres.length > 0
          ? song.genres
          : Array.isArray(song.category) && song.category.length > 0
            ? song.category
            : [];

      return {
        ...song,
        album: normalizedAlbum,
        artists: populatedArtists,
        artist: syncedNames,
        genres: rawGenres,
        category: rawGenres,
      };
    });
  }

  async hydrateSong(song) {
    if (!song) return null;
    const plain = typeof song.toObject === "function" ? song.toObject() : song;
    const [hydrated] = await this.hydrateSongs([plain]);
    return hydrated;
  }

  /**
   * Get a single song by ID
   * @param {string} id - Song MongoDB ObjectId
   * @returns {Promise<Object|null>} Song document or null
   */
  async getById(id) {
    const song = await Song.findById(id).lean();
    return this.hydrateSong(song);
  }

  /**
   * Hydrate an ordered list of song ObjectIds in a single query.
   * Preserves requested order and filters private tracks for non-admin callers.
   */
  async getByIds(ids = [], { includePrivate = false } = {}) {
    const validIds = [
      ...new Set(
        (Array.isArray(ids) ? ids : [])
          .map((id) => String(id || "").trim())
          .filter((id) => mongoose.Types.ObjectId.isValid(id)),
      ),
    ];
    if (validIds.length === 0) return [];

    const query = {
      _id: { $in: validIds.map((id) => new mongoose.Types.ObjectId(id)) },
      ...(!includePrivate && { isPublic: true }),
    };

    const songs = await Song.find(query).select(SONG_PROJECTION).lean();
    const hydrated = await this.hydrateSongs(songs);
    const map = new Map(hydrated.map((s) => [String(s._id), s]));

    return ids
      .map((id) => map.get(String(id)))
      .filter(Boolean);
  }

  /**
   * Get all songs with filters, search, sort, and pagination
   * @param {Object} options - Query options
   * @returns {Promise<{data: Array, pagination: Object}>}
   */
  async getAll({
    search,
    genre,
    genres,
    genreMatch = "any",
    artist,
    artistId,
    language,
    album,
    mood,
    sort,
    isPublic,
    page = 1,
    limit = 20,
  } = {}) {
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const conditions = [];

    // Visibility filter
    if (isPublic !== undefined) {
      conditions.push({ isPublic: isPublic === "true" || isPublic === true });
    }

    // Full-text / substring search across title, artists, genres/categories, language
    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");
      conditions.push({
        $or: [
          { name: searchRegex },
          { artist: searchRegex },
          { genres: searchRegex },
          { category: searchRegex },
          { language: searchRegex },
        ],
      });
    }

    // Multi-genre filter (`genre` or `genres`, matching `any` via $in or `all` via $all)
    const rawGenreInput = genres ?? genre;
    if (rawGenreInput) {
      const parsedGenres = (
        Array.isArray(rawGenreInput)
          ? rawGenreInput
          : String(rawGenreInput).split(",")
      )
        .map((g) => String(g || "").trim().toLowerCase())
        .filter(Boolean);

      if (parsedGenres.length > 0) {
        const regexList = parsedGenres.map(
          (g) => new RegExp(`^${escapeRegex(g)}$`, "i"),
        );
        const op = genreMatch === "all" ? "$all" : "$in";
        conditions.push({
          $or: [
            { genres: { [op]: parsedGenres } },
            { category: { [op]: regexList } },
          ],
        });
      }
    }

    // Multi-artist filter by Artist ID(s) or Name(s)
    const rawArtistId =
      artistId ||
      (artist && mongoose.Types.ObjectId.isValid(String(artist).trim())
        ? String(artist).trim()
        : null);

    if (rawArtistId) {
      const idStrings = (
        Array.isArray(rawArtistId) ? rawArtistId : String(rawArtistId).split(",")
      )
        .map((v) => v.trim())
        .filter((v) => mongoose.Types.ObjectId.isValid(v));

      if (idStrings.length > 0) {
        const objIds = idStrings.map((id) => new mongoose.Types.ObjectId(id));
        const matchedArtistDocs = await Artist.find({ _id: { $in: objIds } })
          .select("name")
          .lean();
        const exactNameRegexes = matchedArtistDocs
          .map((a) => a.name)
          .filter(Boolean)
          .map((n) => new RegExp(`^${escapeRegex(n)}$`, "i"));

        conditions.push({
          $or: [
            { artists: { $in: objIds } },
            { artistId: { $in: objIds } },
            ...(exactNameRegexes.length > 0
              ? [{ artist: { $in: exactNameRegexes } }]
              : []),
          ],
        });
      }
    } else if (artist) {
      const artistTerms = (
        Array.isArray(artist) ? artist : String(artist).split(",")
      )
        .map((a) => String(a || "").trim())
        .filter(Boolean);

      if (artistTerms.length > 0) {
        const nameRegexes = artistTerms.map(
          (term) => new RegExp(escapeRegex(term), "i"),
        );
        const matchingArtists = await Artist.find({
          name: { $in: nameRegexes },
        })
          .select("_id")
          .lean();
        const matchingIds = matchingArtists.map((a) => a._id);

        conditions.push({
          $or: [
            ...(matchingIds.length > 0
              ? [{ artists: { $in: matchingIds } }, { artistId: { $in: matchingIds } }]
              : []),
            { artist: { $in: nameRegexes } },
          ],
        });
      }
    }

    if (language) {
      conditions.push({ language: new RegExp(escapeRegex(language), "i") });
    }
    if (album) conditions.push({ album: album });
    if (mood) conditions.push({ mood: { $in: [mood] } });

    const query = conditions.length > 0 ? { $and: conditions } : {};

    // Sorting
    const sortOptions = this._buildSortOptions(sort);

    // Execute queries
    const [songs, total] = await Promise.all([
      Song.find(query)
        .select(SONG_PROJECTION)
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Song.countDocuments(query),
    ]);

    const normalizedSongs = await this.hydrateSongs(songs);

    return {
      data: normalizedSongs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Get trending songs (by play count)
   * @param {number} limit - Number of songs to return
   * @returns {Promise<Array>}
   */
  async getTrending(limit = 10) {
    const songs = await Song.find({ isPublic: true })
      .select(SONG_PROJECTION)
      .sort({ playCount: -1 })
      .limit(limit)
      .lean();
    return this.hydrateSongs(songs);
  }

  /**
   * Get new arrivals (recently added)
   * @param {number} limit - Number of songs to return
   * @returns {Promise<Array>}
   */
  async getNewArrivals(limit = 10) {
    const songs = await Song.find({ isPublic: true })
      .select(SONG_PROJECTION)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return this.hydrateSongs(songs);
  }

  /**
   * Get songs by mood
   * @param {string} mood - Mood identifier
   * @param {Object} options - Pagination options
   * @returns {Promise<{data: Array, pagination: Object}>}
   */
  async getByMood(mood, { page = 1, limit = 20 } = {}) {
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const query = { mood, isPublic: true };

    const [songs, total] = await Promise.all([
      Song.find(query)
        .select(SONG_PROJECTION)
        .sort({ playCount: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Song.countDocuments(query),
    ]);

    const hydrated = await this.hydrateSongs(songs);

    return {
      data: hydrated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Get aggregated statistics
   * @returns {Promise<Object>}
   */
  async getStats() {
    const pipeline = [
      {
        $addFields: {
          effectiveGenres: {
            $cond: [
              { $gt: [{ $size: { $ifNull: ["$genres", []] } }, 0] },
              "$genres",
              { $ifNull: ["$category", []] },
            ],
          },
          effectiveArtists: {
            $cond: [
              { $gt: [{ $size: { $ifNull: ["$artists", []] } }, 0] },
              "$artists",
              { $ifNull: ["$artist", []] },
            ],
          },
        },
      },
      {
        $facet: {
          totalSongs: [{ $count: "count" }],
          totalPlays: [
            { $group: { _id: null, count: { $sum: "$playCount" } } },
            { $project: { _id: 0, count: 1 } },
          ],
          artistsCount: [
            { $unwind: "$effectiveArtists" },
            { $group: { _id: "$effectiveArtists" } },
            { $count: "count" },
          ],
          categoriesCount: [
            { $unwind: "$effectiveGenres" },
            { $group: { _id: "$effectiveGenres" } },
            { $count: "count" },
          ],
          topSongs: [
            { $sort: { playCount: -1 } },
            { $limit: 10 },
            {
              $project: {
                name: 1,
                artists: 1,
                artist: 1,
                genres: 1,
                playCount: 1,
                imageURL: 1,
              },
            },
          ],
          topArtists: [
            { $unwind: "$artist" },
            { $group: { _id: "$artist", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 },
          ],
          topCategories: [
            { $unwind: "$effectiveGenres" },
            { $group: { _id: "$effectiveGenres", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 },
          ],
          topLanguages: [
            { $group: { _id: "$language", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 },
          ],
        },
      },
    ];

    const stats = await Song.aggregate(pipeline);
    if (stats[0]?.topSongs?.length > 0) {
      stats[0].topSongs = await this.hydrateSongs(stats[0].topSongs);
    }
    return stats[0];
  }

  /**
   * Get mood counts
   * @returns {Promise<Array>}
   */
  async getMoodCounts() {
    return Song.aggregate([
      { $match: { isPublic: true, mood: { $exists: true, $ne: null } } },
      { $group: { _id: "$mood", count: { $sum: 1 } } },
    ]);
  }

  /**
   * Create a new song
   * @param {Object} songData - Song data
   * @returns {Promise<Object>} Created song
   */
  async create(songData) {
    const newSong = new Song(songData);
    const saved = await newSong.save();
    return this.hydrateSong(saved);
  }

  /**
   * Update a song
   * @param {string} id - Song ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object|null>} Updated song or null
   */
  async update(id, updates) {
    const updated = await Song.findByIdAndUpdate(id, updates, {
      returnDocument: "after",
      runValidators: true,
    }).lean();
    return this.hydrateSong(updated);
  }

  /**
   * Delete a song
   * @param {string} id - Song ID
   * @returns {Promise<Object|null>} Deleted song or null
   */
  async delete(id) {
    return Song.findByIdAndDelete(id);
  }

  /**
   * Increment play count
   * @param {string} id - Song ID
   * @returns {Promise<Object|null>} Updated song or null
   */
  async incrementPlayCount(id) {
    return Song.findByIdAndUpdate(
      id,
      { $inc: { playCount: 1 } },
      { returnDocument: "after" },
    );
  }

  // Private helper methods
  _buildSortOptions(sort) {
    switch (sort) {
      case "oldest":
        return { createdAt: 1 };
      case "name":
      case "a-z":
        return { name: 1 };
      case "z-a":
        return { name: -1 };
      case "popularity":
        return { playCount: -1 };
      default:
        return { createdAt: -1 }; // newest first
    }
  }
}

// Export singleton instance
module.exports = new SongService();
