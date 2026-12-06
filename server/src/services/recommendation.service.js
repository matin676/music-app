/**
 * Recommendation Service
 *
 * Business logic layer for personalized song recommendations.
 * Algorithms based on play history, favorites, and song metadata.
 */
const Song = require("../../models/song");
const PlayHistory = require("../../models/playHistory");
const User = require("../../models/user");
const songService = require("./song.service");

class RecommendationService {
  /**
   * Extract top genres from play history
   * @param {Array} history - Play history
   * @param {number} limit - Number of genres
   * @returns {Array} Top genres
   */
  extractTopGenres(history, limit = 5) {
    const genreCounts = {};
    history.forEach((item) => {
      const raw =
        Array.isArray(item.song?.genres) && item.song.genres.length > 0
          ? item.song.genres
          : item.song?.category;
      if (raw) {
        const genres = Array.isArray(raw) ? raw : [raw];
        genres.forEach((genre) => {
          const clean = String(genre || "").trim().toLowerCase();
          if (clean) genreCounts[clean] = (genreCounts[clean] || 0) + 1;
        });
      }
    });

    return Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([genre]) => genre);
  }

  /**
   * Extract top artists from play history
   * @param {Array} history - Play history
   * @param {number} limit - Number of artists
   * @returns {Array} Top artists
   */
  extractTopArtists(history, limit = 5) {
    const artistCounts = {};
    history.forEach((item) => {
      const source =
        Array.isArray(item.song?.artists) && item.song.artists.length > 0
          ? item.song.artists
          : item.song?.artist;
      if (source) {
        const artists = Array.isArray(source) ? source : [source];
        artists.forEach((entry) => {
          const name = typeof entry === "object" ? entry?.name : entry;
          if (name) artistCounts[name] = (artistCounts[name] || 0) + 1;
        });
      }
    });

    return Object.entries(artistCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([artist]) => artist);
  }

  /**
   * Get personalized recommendations
   * @param {string} userId - User ID
   * @param {number} limit - Number of recommendations
   * @returns {Promise<Object>} Recommendations and metadata
   */
  async getRecommendations(userId, limit = 20) {
    // Get user's play history (last 100 plays)
    const history = await PlayHistory.find({ user: userId })
      .populate("song", "genres category artists artist name")
      .sort({ playedAt: -1 })
      .limit(100)
      .lean();

    // Get user's favorites & followed artists
    const user = await User.findById(userId)
      .select("likedSongs followedArtists preferences")
      .populate("followedArtists", "name")
      .lean();

    // Extract top genres and artists from history
    const topGenres = this.extractTopGenres(history);
    const followedNames = (user?.followedArtists || [])
      .map((a) => a?.name)
      .filter(Boolean);
    const followedIds = (user?.followedArtists || [])
      .map((a) => a?._id)
      .filter(Boolean);
    const topArtists = [
      ...new Set([...this.extractTopArtists(history), ...followedNames]),
    ];

    // Get IDs of songs already in history
    const playedSongIds = history
      .map((h) => h.song?._id?.toString())
      .filter(Boolean);

    // Build deterministic recommendation query
    const query = {
      isPublic: true,
      _id: { $nin: playedSongIds },
    };

    if (topGenres.length > 0 || topArtists.length > 0 || followedIds.length > 0) {
      query.$or = [];
      if (topGenres.length > 0) {
        query.$or.push({ genres: { $in: topGenres } });
        query.$or.push({ category: { $in: topGenres } });
      }
      if (followedIds.length > 0) {
        query.$or.push({ artists: { $in: followedIds } });
      }
      if (topArtists.length > 0) {
        query.$or.push({ artist: { $in: topArtists } });
      }
    }

    const candidates = await Song.find(query)
      .select(
        "name imageURL songURL album artists artist artistId language genres category isPublic duration lyrics credits playCount mood createdAt",
      )
      .sort({ playCount: -1, createdAt: -1 })
      .limit(limit * 3)
      .lean();

    const genreSet = new Set(topGenres.map((g) => g.toLowerCase()));
    const artistSet = new Set(topArtists.map((a) => a.toLowerCase()));
    const followedIdSet = new Set(followedIds.map((id) => id.toString()));
    const likedSet = new Set((user?.likedSongs || []).map((id) => id.toString()));

    // Deterministic relevance score based on shared genres, artists, likes, and real playCount
    const scored = candidates
      .map((song) => {
        const songGenres =
          Array.isArray(song.genres) && song.genres.length > 0
            ? song.genres
            : Array.isArray(song.category)
              ? song.category
              : [song.category];
        const songArtistNames = Array.isArray(song.artist)
          ? song.artist
          : [song.artist];
        const songArtistIds = Array.isArray(song.artists) ? song.artists : [];
        const genreScore =
          songGenres.filter((c) => genreSet.has(String(c).toLowerCase()))
            .length * 10;
        const artistNameHits = songArtistNames.filter((a) =>
          artistSet.has(String(a).toLowerCase()),
        ).length;
        const artistIdHits = songArtistIds.filter((id) =>
          followedIdSet.has(String(id)),
        ).length;
        const artistScore = Math.max(artistNameHits, artistIdHits) * 15;
        const likedBonus = likedSet.has(song._id.toString()) ? 5 : 0;
        const popularityScore = Math.log1p(song.playCount || 0) * 3;
        return {
          song,
          score: genreScore + artistScore + likedBonus + popularityScore,
        };
      })
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.song);

    let recommendations = scored.slice(0, limit);

    // Deterministic popularity fallback if fewer than `limit` matched preferences
    if (recommendations.length < limit) {
      const fallbackSongs = await Song.find({
        isPublic: true,
        _id: { $nin: [...playedSongIds, ...recommendations.map((r) => r._id)] },
      })
        .sort({ playCount: -1, createdAt: -1 })
        .limit(limit - recommendations.length)
        .lean();

      recommendations = [...recommendations, ...fallbackSongs];
    }

    recommendations = await songService.hydrateSongs(recommendations);

    return {
      recommendations,
      basedOn: {
        genres: topGenres,
        artists: topArtists,
        historyCount: history.length,
      },
    };
  }

  /**
   * Get similar songs
   * @param {string} songId - Reference song ID
   * @param {number} limit - Number of similar songs
   * @returns {Promise<Object>} Similar songs and metadata
   */
  async getSimilar(songId, limit = 10) {
    const referenceSong = await Song.findById(songId)
      .select("genres category artists artist language")
      .lean();
    if (!referenceSong) {
      return null;
    }

    const refGenres =
      Array.isArray(referenceSong.genres) && referenceSong.genres.length > 0
        ? referenceSong.genres
        : referenceSong.category || [];
    const refArtistIds = Array.isArray(referenceSong.artists)
      ? referenceSong.artists
      : [];
    const refArtistNames = Array.isArray(referenceSong.artist)
      ? referenceSong.artist
      : [];

    const orClauses = [];
    if (refGenres.length > 0) {
      orClauses.push({ genres: { $in: refGenres } });
      orClauses.push({ category: { $in: refGenres } });
    }
    if (refArtistIds.length > 0) {
      orClauses.push({ artists: { $in: refArtistIds } });
    }
    if (refArtistNames.length > 0) {
      orClauses.push({ artist: { $in: refArtistNames } });
    }
    if (referenceSong.language) {
      orClauses.push({ language: referenceSong.language });
    }

    // Find similar songs by genre, artist, or language
    const similarSongs = await Song.find({
      _id: { $ne: songId },
      isPublic: true,
      ...(orClauses.length > 0 && { $or: orClauses }),
    })
      .select(
        "name imageURL songURL album artists artist artistId language genres category isPublic duration playCount mood createdAt",
      )
      .sort({ playCount: -1 })
      .limit(limit)
      .lean();

    const hydratedSimilar = await songService.hydrateSongs(similarSongs);

    return {
      similar: hydratedSimilar,
      basedOn: {
        genres: refGenres,
        categories: refGenres,
        artists: refArtistNames,
        language: referenceSong.language,
      },
    };
  }
}

module.exports = new RecommendationService();
