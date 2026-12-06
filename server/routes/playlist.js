/**
 * Playlist Routes (Refactored)
 *
 * Thin routing layer that delegates to controllers.
 *
 * PUBLIC: GET /public, GET /share/:shareId
 * PRIVATE: All other operations
 */
const router = require("express").Router();

// Middleware
const {
  authenticate,
  requireRegisteredUser,
  asyncHandler,
  writeLimiter,
  validateBody,
  validateParams,
} = require("../src/middleware");
const {
  idParamSchema,
  createPlaylistSchema,
  updatePlaylistSchema,
  playlistSongSchema,
} = require("../src/schemas");
const { cacheMiddleware, TTL } = require("../src/utils/cache");

// Controller
const playlistController = require("../src/controllers/playlist.controller");

/**
 * @route   POST /api/playlists/savePlaylist
 * @desc    Create a new playlist
 * @access  Private
 */
router.post(
  "/savePlaylist",
  authenticate,
  requireRegisteredUser,
  writeLimiter,
  validateBody(createPlaylistSchema),
  asyncHandler(playlistController.create),
);

/**
 * @route   GET /api/playlists/getall
 * @desc    Get all playlists for the authenticated user
 * @access  Private
 */
router.get(
  "/getall",
  authenticate,
  requireRegisteredUser,
  cacheMiddleware(TTL.SHORT, (req) => `playlists:${req.user._id}`),
  asyncHandler(playlistController.getAll),
);

/**
 * @route   GET /api/playlists/public
 * @desc    Get all public playlists (for discovery)
 * @access  Public
 */
router.get(
  "/public",
  cacheMiddleware(TTL.MEDIUM),
  asyncHandler(playlistController.getPublic),
);

/**
 * @route   GET /api/playlists/getplaylist/:id
 * @desc    Get a single playlist by ID
 * @access  Private (owner only or public)
 */
router.get(
  "/getplaylist/:id",
  authenticate,
  requireRegisteredUser,
  validateParams(idParamSchema),
  asyncHandler(playlistController.getById),
);

/**
 * @route   GET /api/playlists/share/:shareId
 * @desc    Get a playlist by its share link (public access)
 * @access  Public
 */
router.get("/share/:shareId", asyncHandler(playlistController.getByShareId));

/**
 * @route   POST /api/playlists/:id/share
 * @desc    Generate or get share link for a playlist
 * @access  Private (owner only)
 */
router.post(
  "/:id/share",
  authenticate,
  requireRegisteredUser,
  writeLimiter,
  validateParams(idParamSchema),
  asyncHandler(playlistController.generateShareLink),
);

/**
 * @route   DELETE /api/playlists/:id/share
 * @desc    Revoke share link for a playlist
 * @access  Private (owner only)
 */
router.delete(
  "/:id/share",
  authenticate,
  requireRegisteredUser,
  writeLimiter,
  validateParams(idParamSchema),
  asyncHandler(playlistController.revokeShareLink),
);

/**
 * @route   PUT /api/playlists/update/:id
 * @desc    Update playlist name, image, and visibility
 * @access  Private (owner only)
 */
router.put(
  "/update/:id",
  authenticate,
  requireRegisteredUser,
  writeLimiter,
  validateParams(idParamSchema),
  validateBody(updatePlaylistSchema),
  asyncHandler(playlistController.update),
);

/**
 * @route   PUT /api/playlists/update/:id/add
 * @desc    Add a song to playlist
 * @access  Private (owner only)
 */
router.put(
  "/update/:id/add",
  authenticate,
  requireRegisteredUser,
  writeLimiter,
  validateParams(idParamSchema),
  validateBody(playlistSongSchema),
  asyncHandler(playlistController.addSong),
);

/**
 * @route   PUT /api/playlists/update/:id/remove
 * @desc    Remove a song from playlist
 * @access  Private (owner only)
 */
router.put(
  "/update/:id/remove",
  authenticate,
  requireRegisteredUser,
  writeLimiter,
  validateParams(idParamSchema),
  validateBody(playlistSongSchema),
  asyncHandler(playlistController.removeSong),
);

/**
 * @route   DELETE /api/playlists/deleteplaylist/:id
 * @desc    Delete a playlist
 * @access  Private (owner only)
 */
router.delete(
  "/deleteplaylist/:id",
  authenticate,
  requireRegisteredUser,
  writeLimiter,
  validateParams(idParamSchema),
  asyncHandler(playlistController.delete),
);

module.exports = router;
