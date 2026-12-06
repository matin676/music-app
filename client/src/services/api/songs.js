/**
 * Songs API Service
 *
 * All API calls related to songs
 * Response format: { success, message, data, timestamp }
 */
import apiClient from "./client";

export const songsApi = {
  /**
   * Get all songs with optional pagination
   * @param {Object} params - Query params (search, genre, artist, language, album, sort, page, limit)
   * @returns {Promise<Object>} { data: Song[], pagination: { page, limit, total, totalPages } }
   */
  getAll: async (params = {}, config = {}) => {
    const response = await apiClient.get("/api/songs/getall", {
      ...config,
      params,
    });
    const payload = response.data;

    if (payload && Array.isArray(payload.data) && payload.pagination) {
      return {
        data: payload.data,
        pagination: payload.pagination,
      };
    }

    if (Array.isArray(payload)) {
      return {
        data: payload,
        pagination: {
          page: 1,
          limit: payload.length,
          total: payload.length,
          totalPages: 1,
        },
      };
    }

    return {
      data: [],
      pagination: { page: 1, limit: 0, total: 0, totalPages: 0 },
    };
  },

  /**
   * Get a single song by ID
   * @param {string} id - Song ID
   * @returns {Promise<Object>} Song object
   */
  getOne: async (id, config = {}) => {
    const response = await apiClient.get(`/api/songs/getone/${id}`, config);
    return response.data;
  },

  /**
   * Create a new song (Admin only)
   * @param {Object} songData - Song data
   * @returns {Promise<Object>} Created song
   */
  create: async (songData) => {
    const response = await apiClient.post("/api/songs/save", songData);
    return response.data;
  },

  /**
   * Update a song (Admin only)
   * @param {string} id - Song ID
   * @param {Object} songData - Updated song data
   * @returns {Promise<Object>} Updated song
   */
  update: async (id, songData) => {
    const response = await apiClient.put(`/api/songs/update/${id}`, songData);
    return response.data;
  },

  /**
   * Increment song play count and record to user history (identity derived from verified token)
   * @param {string} id - Song ID
   * @returns {Promise<Object>} Updated song
   */
  incrementPlayCount: async (id) => {
    const response = await apiClient.put(`/api/songs/play/${id}`, {});
    return response.data;
  },

  /**
   * Delete a song (Admin only)
   * @param {string} id - Song ID
   * @returns {Promise<void>}
   */
  delete: async (id) => {
    await apiClient.delete(`/api/songs/delete/${id}`);
  },

  /**
   * Get trending songs (sorted by playCount descending)
   * @param {number} limit - Number of songs to fetch
   * @returns {Promise<Array>} Array of trending songs
   */
  getTrending: async (limit = 10, config = {}) => {
    const response = await apiClient.get("/api/songs/getall", {
      ...config,
      params: { sort: "popularity", limit, isPublic: true },
    });
    return response.data?.data || [];
  },

  /**
   * Get new arrivals (sorted by createdAt descending - default)
   * @param {number} limit - Number of songs to fetch
   * @returns {Promise<Array>} Array of new songs
   */
  getNewArrivals: async (limit = 10, config = {}) => {
    const response = await apiClient.get("/api/songs/getall", {
      ...config,
      params: { limit, isPublic: true },
    });
    return response.data?.data || [];
  },

  /**
   * Get song stats including trending songs
   * @returns {Promise<Object>} Stats object with trendingSongs, etc.
   */
  getStats: async (config = {}) => {
    const response = await apiClient.get("/api/songs/stats", config);
    return response.data;
  },
};
