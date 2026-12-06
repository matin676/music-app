/**
 * Recommendation Controller
 *
 * Handles HTTP request/response for recommendations.
 * Delegates business logic to RecommendationService.
 */
const recommendationService = require("../services/recommendation.service");
const ApiResponse = require("../utils/apiResponse");

/**
 * @route   GET /api/recommendations
 * @desc    Get personalized song recommendations
 * @access  Private
 */
const getRecommendations = async (req, res) => {
  const userId = req.user._id;
  const limit = Math.min(parseInt(req.query.limit) || 20, 50);

  const recommendations = await recommendationService.getRecommendations(
    userId,
    limit,
  );

  return ApiResponse.success(res, recommendations, "Recommendations retrieved");
};

/**
 * @route   GET /api/recommendations/similar/:songId
 * @desc    Get songs similar to a specific song
 * @access  Public
 */
const getSimilar = async (req, res) => {
  const { songId } = req.params;
  const limit = Math.min(parseInt(req.query.limit) || 10, 20);

  const result = await recommendationService.getSimilar(songId, limit);

  if (!result) {
    return ApiResponse.notFound(res, "Song not found");
  }

  return ApiResponse.success(res, result, "Similar songs retrieved");
};

module.exports = {
  getRecommendations,
  getSimilar,
};
