const adminService = require("../services/admin.service");
const artistService = require("../services/artist.service");
const albumService = require("../services/album.service");
const songController = require("./song.controller");
const ApiResponse = require("../utils/apiResponse");
const { invalidate } = require("../utils/cache");

/**
 * @route   GET /api/admin/stats
 * @desc    Get dashboard statistics
 * @access  Private/Admin
 */
const getDashboardStats = async (req, res) => {
  const allowedRanges = new Set(["7d", "30d", "90d", "1y"]);
  const rawRange =
    typeof req.query.range === "string" ? req.query.range.trim() : "7d";
  const range = allowedRanges.has(rawRange) ? rawRange : "7d";
  const stats = await adminService.getDashboardStats(range);
  return ApiResponse.success(res, stats, "Dashboard stats retrieved");
};

/**
 * @route   POST /api/admin/artist
 * @desc    Create a new artist (whitelisted fields only)
 * @access  Private/Admin
 */
const createArtist = async (req, res) => {
  const { name, imageURL, twitter, instagram, description, spotifyId, verified } =
    req.body;
  const artist = await artistService.create({
    name,
    imageURL,
    twitter,
    instagram,
    description,
    spotifyId,
    verified,
  });
  invalidate.artists();
  return ApiResponse.created(res, { artist }, "Artist created successfully");
};

/**
 * @route   POST /api/admin/album
 * @desc    Create a new album (whitelisted fields only)
 * @access  Private/Admin
 */
const createAlbum = async (req, res) => {
  const { name, imageURL, artist, artistId, description, releaseYear } = req.body;
  const album = await albumService.create({
    name,
    imageURL,
    artist,
    artistId,
    description,
    releaseYear,
  });
  invalidate.albums();
  return ApiResponse.created(res, { album }, "Album created successfully");
};

/**
 * @route   POST /api/admin/song
 * @desc    Upload/Create a new song (delegates to SongController for multi-artist/genre resolution)
 * @access  Private/Admin
 */
const createSong = async (req, res) => songController.create(req, res);

module.exports = {
  getDashboardStats,
  createArtist,
  createAlbum,
  createSong,
};
