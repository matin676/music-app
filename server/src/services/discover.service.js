/**
 * Discover Service
 *
 * Aggregates initial home/studio landing data in parallel so the client
 * renders the full editorial stage in a single round-trip.
 */
const songService = require("./song.service");
const artistService = require("./artist.service");
const albumService = require("./album.service");
const playlistService = require("./playlist.service");
const recommendationService = require("./recommendation.service");
const userService = require("./user.service");
const User = require("../../models/user");

class DiscoverService {
  async getHomeFeed() {
    const [
      trendingRes,
      newestRes,
      artistsRes,
      albumsRes,
      playlistsRes,
      moods,
    ] = await Promise.all([
      songService.getAll({ sort: "popularity", isPublic: true, limit: 12 }),
      songService.getAll({ sort: "newest", isPublic: true, limit: 8 }),
      artistService.getAll({ sort: "popularity", limit: 12 }),
      albumService.getAll({ limit: 12 }),
      playlistService.getPublicPlaylists(1, 6),
      songService.getMoodCounts(),
    ]);

    const trending = Array.isArray(trendingRes) ? trendingRes : trendingRes?.data || [];
    const newReleases = Array.isArray(newestRes) ? newestRes : newestRes?.data || [];
    const artists = Array.isArray(artistsRes) ? artistsRes : artistsRes?.data || [];
    const albums = Array.isArray(albumsRes) ? albumsRes : albumsRes?.data || [];
    const publicPlaylists = Array.isArray(playlistsRes)
      ? playlistsRes
      : playlistsRes?.data || [];

    return {
      featured: trending[0] || newReleases[0] || null,
      trending,
      newReleases,
      artists,
      albums,
      publicPlaylists,
      moods: Array.isArray(moods) ? moods : [],
    };
  }

  /**
   * Consolidated mobile bootstrap feed: returns public discovery sections plus,
   * when authenticated, the user's profile, playlists, personalized recommendations,
   * recently played tracks, and cross-device playback resume state in one round-trip.
   */
  async getMobileBootstrap(authUser) {
    const publicFeed = await this.getHomeFeed();
    const userId = authUser?._id;

    if (!userId) {
      return {
        ...publicFeed,
        user: null,
        playlists: [],
        recommendations: null,
        recentlyPlayed: [],
        playbackState: null,
      };
    }

    const [dbUser, playlists, recommendations, recentlyPlayed, playbackState] =
      await Promise.all([
        User.findById(userId)
          .select("-history -__v")
          .lean()
          .catch(() => null),
        playlistService.getUserPlaylists(userId).catch(() => []),
        recommendationService.getRecommendations(userId, 12).catch(() => null),
        userService.getHistory(userId, 15).catch(() => []),
        userService.getPlaybackState(userId).catch(() => null),
      ]);

    return {
      ...publicFeed,
      user: dbUser,
      playlists: Array.isArray(playlists) ? playlists : [],
      recommendations,
      recentlyPlayed: Array.isArray(recentlyPlayed) ? recentlyPlayed : [],
      playbackState,
    };
  }
}

module.exports = new DiscoverService();
