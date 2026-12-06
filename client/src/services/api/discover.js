import apiClient from "./client";

export const discoverApi = {
  getHomeFeed: async (config = {}) => {
    const response = await apiClient.get("/api/discover", config);
    return response.data || response;
  },
};
