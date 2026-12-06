/**
 * Recommendations API Service
 *
 * API client for recommendation endpoints
 */
import apiClient from "./client";

export const recommendationsApi = {
  /**
   * Get personalized recommendations for the current user
   * @param {number} limit - Max recommendations to return
   */
  getRecommendations: async (limit = 20, config = {}) => {
    const response = await apiClient.get("/api/recommendations", {
      ...config,
      params: { limit },
    });
    return response.data;
  },

  /**
   * Get songs similar to a specific song
   * @param {string} songId - Song ID to find similar songs for
   * @param {number} limit - Max similar songs to return
   */
  getSimilarSongs: async (songId, limit = 10, config = {}) => {
    const response = await apiClient.get(
      `/api/recommendations/similar/${songId}`,
      { ...config, params: { limit } },
    );
    return response.data;
  },
};
