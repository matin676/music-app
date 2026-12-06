import apiClient from "./client";

/**
 * Upload Service
 * Handles uploading files to the backend server
 *
 * Notice: This relies directly on Axios without a standard wrapper in some cases
 * to enable upload progress tracking which requires config.onUploadProgress
 */
export const uploadApi = {
  /**
   * Upload an image to the backend
   * @param {File} file - The image file
   * @param {Function} onProgress - Callback for upload progress (0-100)
   * @returns {Promise<{secure_url: string, public_id: string}>}
   */
  uploadImage: async (file, onProgress) => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await apiClient.post("/api/upload/image", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });

    return response.data;
  },

  /**
   * Upload an audio file to the backend
   * @param {File} file - The audio file
   * @param {Function} onProgress - Callback for upload progress (0-100)
   * @returns {Promise<{secure_url: string, public_id: string}>}
   */
  uploadAudio: async (file, onProgress) => {
    const formData = new FormData();
    formData.append("audio", file);

    const response = await apiClient.post("/api/upload/audio", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });

    return response.data;
  },

  /**
   * Delete an asset by its URL
   * @param {string} url - The URL of the asset to delete
   * @param {string} resourceType - 'image' or 'video' (audio)
   */
  deleteAsset: async (url, resourceType = "image") => {
    const response = await apiClient.delete("/api/upload/delete", {
      data: { url, resourceType },
    });
    return response.data;
  },
};
