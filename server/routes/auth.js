/**
 * User Routes (Refactored)
 *
 * Thin routing layer that delegates to controllers.
 *
 * PUBLIC: GET /login
 * PRIVATE: All other operations
 */
const router = require("express").Router();

// Middleware
const {
  authenticate,
  requireAdmin,
  asyncHandler,
  writeLimiter,
  validateBody,
  validateParams,
} = require("../src/middleware");
const {
  userIdParamSchema,
  userArtistParamSchema,
  updateProfileSchema,
  updateRoleSchema,
  toggleFavouriteSchema,
  playbackSyncSchema,
} = require("../src/schemas");
const { cacheMiddleware, TTL } = require("../src/utils/cache");

// Controller
const userController = require("../src/controllers/user.controller");

/**
 * @route   GET /api/users/session (and legacy GET /api/users/login alias)
 * @desc    Validate Firebase Google OAuth ID token and sync/provision user
 * @access  Public (requires valid Firebase ID token)
 */
router.get("/session", asyncHandler(userController.syncSession));
router.post("/session", asyncHandler(userController.syncSession));
router.get("/login", asyncHandler(userController.syncSession));

/**
 * @route   GET /api/users/getusers
 * @desc    Get all users (Admin only)
 * @access  Private/Admin
 */
router.get(
  "/getusers",
  authenticate,
  requireAdmin,
  cacheMiddleware(TTL.SHORT),
  asyncHandler(userController.getAll),
);

/**
 * @route   PUT /api/users/updaterole/:userId
 * @desc    Update a user's role (Admin only)
 * @access  Private/Admin
 */
router.put(
  "/updaterole/:userId",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(userIdParamSchema),
  validateBody(updateRoleSchema),
  asyncHandler(userController.updateRole),
);

/**
 * @route   DELETE /api/users/deleteuser/:userId
 * @desc    Delete a user (Admin only)
 * @access  Private/Admin
 */
router.delete(
  "/deleteuser/:userId",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(userIdParamSchema),
  asyncHandler(userController.deleteUser),
);

/**
 * @route   PUT /api/users/updateuser/:userId
 * @desc    Update user profile (owner or admin)
 * @access  Private
 */
router.put(
  "/updateuser/:userId",
  authenticate,
  writeLimiter,
  validateParams(userIdParamSchema),
  validateBody(updateProfileSchema),
  asyncHandler(userController.updateProfile),
);

/**
 * @route   PUT /api/users/updateFavourites/:userId
 * @desc    Toggle a song in user's favourites
 * @access  Private
 */
router.put(
  "/updateFavourites/:userId",
  authenticate,
  writeLimiter,
  validateParams(userIdParamSchema),
  validateBody(toggleFavouriteSchema),
  asyncHandler(userController.toggleFavourite),
);

/**
 * @route   GET /api/users/:userId/history
 * @desc    Get user's play history (recently played songs)
 * @access  Private (user can only access own history)
 */
router.get(
  "/:userId/history",
  authenticate,
  validateParams(userIdParamSchema),
  cacheMiddleware(TTL.SHORT),
  asyncHandler(userController.getHistory),
);

/**
 * @route   DELETE /api/users/:userId/history
 * @desc    Clear user's play history
 * @access  Private (user can only clear own history)
 */
router.delete(
  "/:userId/history",
  authenticate,
  writeLimiter,
  validateParams(userIdParamSchema),
  asyncHandler(userController.clearHistory),
);

/**
 * @route   PUT /api/users/:userId/favourite-artist/:artistId
 * @desc    Toggle favourite artist (add/remove)
 * @access  Private (user can only update own favourites)
 */
router.put(
  "/:userId/favourite-artist/:artistId",
  authenticate,
  writeLimiter,
  validateParams(userArtistParamSchema),
  asyncHandler(userController.toggleFavouriteArtist),
);

/**
 * @route   GET /api/users/:userId/favourite-artists
 * @desc    Get user's favourite artists
 * @access  Private (user can only access own favourites)
 */
router.get(
  "/:userId/favourite-artists",
  authenticate,
  validateParams(userIdParamSchema),
  cacheMiddleware(TTL.SHORT),
  asyncHandler(userController.getFavouriteArtists),
);

/**
 * @route   GET /api/users/:userId/playback
 * @desc    Get user's cross-device playback resume state
 * @access  Private (owner only)
 */
router.get(
  "/:userId/playback",
  authenticate,
  validateParams(userIdParamSchema),
  asyncHandler(userController.getPlaybackState),
);

/**
 * @route   PUT /api/users/:userId/playback
 * @desc    Sync user's cross-device playback resume state
 * @access  Private (owner only)
 */
router.put(
  "/:userId/playback",
  authenticate,
  writeLimiter,
  validateParams(userIdParamSchema),
  validateBody(playbackSyncSchema),
  asyncHandler(userController.updatePlaybackState),
);

module.exports = router;
