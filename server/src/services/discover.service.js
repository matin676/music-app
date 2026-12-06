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
}

module.exports = new DiscoverService();
