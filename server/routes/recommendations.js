/**
 * Recommendations Routes
 *
 * Thin routing layer for recommendation operations.
 */
const router = require("express").Router();

// Middleware
const {
  authenticate,
  requireRegisteredUser,
  asyncHandler,
  validateParams,
} = require("../src/middleware");
const { songIdParamSchema } = require("../src/schemas");
const { cacheMiddleware, TTL } = require("../src/utils/cache");

// Controller
const recommendationController = require("../src/controllers/recommendation.controller");

/**
 * @route   GET /api/recommendations
 * @desc    Get personalized song recommendations
 * @access  Private
 */
router.get(
  "/",
  authenticate,
  requireRegisteredUser,
  cacheMiddleware(TTL.MEDIUM, (req) => `recommendations:${req.user._id}`),
  asyncHandler(recommendationController.getRecommendations),
);

/**
 * @route   GET /api/recommendations/similar/:songId
 * @desc    Get songs similar to a specific song
 * @access  Public
 */
router.get(
  "/similar/:songId",
  validateParams(songIdParamSchema),
  cacheMiddleware(
    TTL.LONG,
    (req) => `recommendations:similar:${req.params.songId}`,
  ),
  asyncHandler(recommendationController.getSimilar),
);

module.exports = router;
