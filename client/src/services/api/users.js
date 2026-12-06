/**
 * Users API Service
 */
import apiClient from "./client";

export const usersApi = {
  /**
   * Verify Google OAuth Firebase ID token and idempotently provision/sync user session
   * @param {string} token - Firebase ID token
   * @returns {Promise<Object>} Server user data
   */
  validate: async (token) => {
    const response = await apiClient.post(
      "/api/users/session",
      {},
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    return response;
  },

  /**
   * Sync authenticated session (token auto-attached by API client interceptor)
   */
  login: async () => {
    const response = await apiClient.get("/api/users/session");
    return response.data;
  },

  /**
   * Get all users (Admin only)
   */
  getAll: async (params = {}, config = {}) => {
    const response = await apiClient.get("/api/users/getusers", {
      ...config,
      params,
    });
    return response.data;
  },

  /**
   * Update user role (Admin only)
   */
  updateRole: async (userId, role) => {
    const response = await apiClient.put(`/api/users/updaterole/${userId}`, {
      data: { role },
    });
    return response.data;
  },

  /**
   * Delete a user (Admin only)
   */
  delete: async (userId) => {
    await apiClient.delete(`/api/users/deleteuser/${userId}`);
  },

  /**
   * Update user profile
   */
  updateProfile: async (userId, profileData) => {
    const response = await apiClient.put(
      `/api/users/updateuser/${userId}`,
      profileData,
    );
    return response.data;
  },

  /**
   * Toggle song in favourites
   */
  toggleFavourite: async (userId, songId) => {
    const response = await apiClient.put(
      `/api/users/updateFavourites/${userId}`,
      { songId },
    );
    return response.data;
  },

  /**
   * Toggle artist in user's followed artists
   */
  toggleFavouriteArtist: async (userId, artistId) => {
    const response = await apiClient.put(
      `/api/users/${userId}/favourite-artist/${artistId}`,
      {},
    );
    return response.data;
  },

  /**
   * Get user's play history (recently played songs)
   * @param {string} userId - User's MongoDB ID
   * @param {number} limit - Max number of entries (default 50)
   */
  getPlayHistory: async (userId, limit = 50, config = {}) => {
    const response = await apiClient.get(`/api/users/${userId}/history`, {
      ...config,
      params: { limit },
    });
    return response.data;
  },

  /**
   * Clear user's play history
   * @param {string} userId - User's MongoDB ID
   */
  clearPlayHistory: async (userId) => {
    const response = await apiClient.delete(`/api/users/${userId}/history`);
    return response.data;
  },
};
