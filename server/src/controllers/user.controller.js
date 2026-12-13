/**
 * User Controller
 *
 * Handles HTTP request/response for user operations.
 * Delegates business logic to UserService.
 */
const userService = require("../services/user.service");
const ApiResponse = require("../utils/apiResponse");
const logger = require("../utils/logger");
const { extractBearerToken } = require("../middleware/auth");
const { invalidate } = require("../utils/cache");

/**
 * @route   GET /api/users/login | POST /api/users/session | GET /api/users/session
 * @desc    Verify Firebase Google OAuth ID token and idempotently sync/provision user
 * @access  Public (requires valid Firebase ID token in Authorization Bearer header)
 */
const syncSession = async (req, res) => {
  const token = extractBearerToken(req.headers.authorization);

  if (!token) {
    return ApiResponse.unauthorized(res, "Invalid or missing token");
  }

  try {
    const { user, isNew } = await userService.syncFirebaseUser(token);

    if (isNew) {
      return ApiResponse.created(res, { user }, "User registered successfully");
    }

    return ApiResponse.success(res, { user }, "Login successful");
  } catch (error) {
    logger.warn("[syncSession] Authentication sync failed:", {
      code: error?.code,
      message: error?.message,
    });

    if (error?.code === "auth/service-unavailable") {
      return res.status(503).json({
        success: false,
        message: "Authentication service unavailable",
        error: error.code,
        timestamp: new Date().toISOString(),
      });
    }

    if (typeof error?.code === "string" && error.code.startsWith("auth/")) {
      const message =
        error.code === "auth/unsupported-provider"
          ? "Only Google Sign-In is supported"
          : "Invalid or expired token";
      return ApiResponse.unauthorized(res, message);
    }

    throw error;
  }
};

/**
 * @route   GET /api/users/getusers
 * @desc    Get all users (Admin only)
 * @access  Private/Admin
 */
const getAll = async (req, res) => {
  const { page, limit } = req.query;
  const users = await userService.getAll({ page, limit });
  return ApiResponse.success(res, users, "Users retrieved successfully");
};

/**
 * @route   PUT /api/users/updaterole/:userId
 * @desc    Update a user's role (Admin only)
 * @access  Private/Admin
 */
const updateRole = async (req, res) => {
  const { role } = req.body.data || req.body;

  if (!role || !["member", "user", "admin"].includes(role)) {
    return ApiResponse.validationError(
      res,
      null,
      "Invalid role. Must be 'member' or 'admin'",
    );
  }

  const user = await userService.updateRole(req.params.userId, role);

  if (!user) {
    return ApiResponse.notFound(res, "User not found");
  }

  invalidate.users();
  return ApiResponse.success(res, { user }, "User role updated successfully");
};

/**
 * @route   DELETE /api/users/deleteuser/:userId
 * @desc    Delete a user (Admin only)
 * @access  Private/Admin
 */
const deleteUser = async (req, res) => {
  // Prevent self-deletion
  if (req.user._id === req.params.userId) {
    return ApiResponse.badRequest(res, "Cannot delete your own account");
  }

  const result = await userService.delete(req.params.userId);

  if (!result) {
    return ApiResponse.notFound(res, "User not found");
  }

  invalidate.users();
  return ApiResponse.success(res, null, "User deleted successfully");
};

/**
 * @route   PUT /api/users/updateuser/:userId
 * @desc    Update user profile (owner or admin)
 * @access  Private
 */
const updateProfile = async (req, res) => {
  const isOwner = req.params.userId === req.user._id;
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAdmin) {
    return ApiResponse.forbidden(res, "You can only update your own profile");
  }

  // Email remains authoritative from verified Firebase Google OAuth claims
  const updates = {};
  const { name, imageURL } = req.body;
  if (name !== undefined) updates.name = name;
  if (imageURL !== undefined) updates.imageURL = imageURL;

  const updatedUser = await userService.updateProfile(req.params.userId, updates);

  if (!updatedUser) {
    return ApiResponse.notFound(res, "User not found");
  }

  invalidate.users();
  return ApiResponse.success(
    res,
    { user: updatedUser },
    "Profile updated successfully",
  );
};

/**
 * @route   PUT /api/users/updateFavourites/:userId
 * @desc    Toggle a song in user's favourites
 * @access  Private
 */
const toggleFavourite = async (req, res) => {
  if (req.params.userId !== req.user._id) {
    return ApiResponse.forbidden(
      res,
      "You can only update your own favourites",
    );
  }

  const { songId } = req.body;

  if (!songId) {
    return ApiResponse.validationError(res, null, "Song ID is required");
  }

  try {
    const { user, action } = await userService.toggleFavourite(
      req.params.userId,
      songId,
    );
    return ApiResponse.success(res, { user }, `Song ${action} favourites`);
  } catch (error) {
    return ApiResponse.notFound(res, error.message);
  }
};

/**
 * @route   GET /api/users/:userId/favourite-artists
 * @desc    Get user's favourite artists
 * @access  Private (user can only access own favourites)
 */
const getFavouriteArtists = async (req, res) => {
  if (req.params.userId !== req.user._id) {
    return ApiResponse.forbidden(
      res,
      "You can only access your own favourites",
    );
  }

  try {
    const artists = await userService.getFavouriteArtists(req.params.userId);
    return ApiResponse.success(res, artists, "Favourite artists retrieved");
  } catch (error) {
    return ApiResponse.notFound(res, error.message);
  }
};

/**
 * @route   PUT /api/users/:userId/favourite-artist/:artistId
 * @desc    Toggle favourite artist (add/remove)
 * @access  Private (user can only update own favourites)
 */
const toggleFavouriteArtist = async (req, res) => {
  if (req.params.userId !== req.user._id) {
    return ApiResponse.forbidden(
      res,
      "You can only update your own favourites",
    );
  }

  try {
    const { user, action } = await userService.toggleFavouriteArtist(
      req.params.userId,
      req.params.artistId,
    );
    invalidate.artists();
    return ApiResponse.success(res, { user }, `Artist ${action} favourites`);
  } catch (error) {
    return ApiResponse.notFound(res, error.message);
  }
};

/**
 * @route   GET /api/users/:userId/history
 * @desc    Get user's play history (recently played songs)
 * @access  Private (user can only access own history)
 */
const getHistory = async (req, res) => {
  if (req.params.userId !== req.user._id) {
    return ApiResponse.forbidden(res, "You can only access your own history");
  }

  const limit = parseInt(req.query.limit) || 50;
  const history = await userService.getHistory(req.params.userId, limit);

  return ApiResponse.success(res, history, "Play history retrieved");
};

/**
 * @route   DELETE /api/users/:userId/history
 * @desc    Clear user's play history
 * @access  Private (user can only clear own history)
 */
const clearHistory = async (req, res) => {
  if (req.params.userId !== req.user._id) {
    return ApiResponse.forbidden(res, "You can only clear your own history");
  }

  await userService.clearHistory(req.params.userId);
  invalidate.userHistory(req.params.userId);
  invalidate.recommendations(req.params.userId);

  return ApiResponse.success(res, null, "Play history cleared");
};

const getPlaybackState = async (req, res) => {
  if (req.params.userId !== req.user._id) {
    return ApiResponse.forbidden(res, "You can only access your own playback state");
  }
  const playbackState = await userService.getPlaybackState(req.params.userId);
  return ApiResponse.success(res, playbackState, "Playback state retrieved");
};

const updatePlaybackState = async (req, res) => {
  if (req.params.userId !== req.user._id) {
    return ApiResponse.forbidden(res, "You can only update your own playback state");
  }
  const playbackState = await userService.updatePlaybackState(
    req.params.userId,
    req.body,
  );
  return ApiResponse.success(res, playbackState, "Playback state synced");
};

module.exports = {
  syncSession,
  login: syncSession,
  getAll,
  updateRole,
  deleteUser,
  updateProfile,
  toggleFavourite,
  getFavouriteArtists,
  toggleFavouriteArtist,
  getHistory,
  clearHistory,
  getPlaybackState,
  updatePlaybackState,
};
