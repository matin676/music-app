/**
 * Cloudinary Helper Utilities
 *
 * Helper functions for Cloudinary asset management:
 * - Stream buffer uploads directly to Cloudinary v2
 * - Extract public_id from Cloudinary URLs for deletion
 * - Delete assets from Cloudinary
 */
const { Readable } = require("stream");
const cloudinary = require("../../config/cloudinary.config");
const logger = require("./logger");

/**
 * Upload an in-memory file buffer to Cloudinary via upload_stream.
 *
 * @param {Buffer} buffer - File buffer from Multer memoryStorage
 * @param {Object} options - Cloudinary uploader options
 * @returns {Promise<{ secure_url: string, public_id: string, bytes: number, duration?: number, format?: string }>}
 */
const uploadBufferToCloudinary = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    if (!buffer || !Buffer.isBuffer(buffer)) {
      return reject(new Error("Invalid file buffer"));
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        timeout: 120000,
        ...options,
      },
      (error, result) => {
        if (error) {
          logger.error("Cloudinary upload_stream failed:", error);
          return reject(error);
        }
        resolve(result);
      },
    );

    const readable = new Readable();
    readable._read = () => {};
    readable.push(buffer);
    readable.push(null);
    readable.pipe(uploadStream);
  });
};

/**
 * Extract the public_id from a Cloudinary URL.
 *
 * Handles standard and transformed Cloudinary URLs:
 *   https://res.cloudinary.com/{cloud_name}/{resource_type}/upload/[transformations/]v{version}/{public_id}.{ext}
 *
 * @param {string} url - The Cloudinary secure_url
 * @returns {string|null} The public_id (including folder path) or null if not a Cloudinary URL
 */
const extractPublicId = (url) => {
  if (!url || typeof url !== "string" || !url.includes("res.cloudinary.com")) {
    return null;
  }

  try {
    const cleanUrl = url.split("?")[0];
    const uploadIndex = cleanUrl.indexOf("/upload/");
    if (uploadIndex === -1) return null;

    let afterUpload = cleanUrl.slice(uploadIndex + "/upload/".length);
    const segments = afterUpload.split("/").filter(Boolean);

    // Strip transformation segments until version segment (v123456) or folder/public_id
    const versionIdx = segments.findIndex((seg) => /^v\d+$/.test(seg));
    const relevantSegments =
      versionIdx !== -1 ? segments.slice(versionIdx + 1) : segments;

    if (relevantSegments.length === 0) return null;

    const fullPath = relevantSegments.join("/");
    return fullPath.replace(/\.[^/.]+$/, "");
  } catch (error) {
    logger.warn(`Failed to extract public_id from URL: ${url}`, error);
    return null;
  }
};

/**
 * Delete a Cloudinary asset by its URL.
 *
 * @param {string} url - The Cloudinary secure_url to delete
 * @param {string} resourceType - The resource type: "image" or "video" (used for audio too)
 * @returns {Promise<boolean>} True if deleted successfully, false otherwise
 */
const deleteCloudinaryAsset = async (url, resourceType = "image") => {
  const publicId = extractPublicId(url);
  if (!publicId) {
    logger.warn(`Cannot delete: not a Cloudinary URL or invalid format: ${url}`);
    return false;
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
    logger.info(`Cloudinary asset deleted: ${publicId} (${result.result})`);
    return result.result === "ok" || result.result === "not found";
  } catch (error) {
    logger.error(`Failed to delete Cloudinary asset: ${publicId}`, error);
    return false;
  }
};

const isSafeMediaUrl = (url, { allowRelative = true } = {}) => {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    if (!["https:", "http:"].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    // Block obvious internal/metadata hosts (basic SSRF guard)
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "169.254.169.254" ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return process.env.NODE_ENV !== "production";
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * Check if a URL strictly points to this app's Cloudinary account (or res.cloudinary.com).
 * Prevents host-spoofing like https://evil.com/?res.cloudinary.com.
 * @param {string} url
 * @returns {boolean}
 */
const isCloudinaryUrl = (url) => {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname.toLowerCase() !== "res.cloudinary.com") return false;
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    if (cloudName && !parsed.pathname.startsWith(`/${cloudName}/`)) {
      return false;
    }
    return parsed.pathname.includes("/upload/");
  } catch {
    return false;
  }
};

const cleanupUnusedAsset = async (url, resourceType = "image") => {
  if (!url || !isCloudinaryUrl(url)) return false;
  const Song = require("../../models/song");
  const Album = require("../../models/album");
  const Artist = require("../../models/artist");
  const Playlist = require("../../models/playlist");
  const User = require("../../models/user");

  if (resourceType === "video") {
    const stillUsed = await Song.exists({ songURL: url });
    if (stillUsed) return false;
    return deleteCloudinaryAsset(url, "video");
  }

  const [inSong, inAlbum, inArtist, inPlaylist, inUser] = await Promise.all([
    Song.exists({ imageURL: url }),
    Album.exists({ imageURL: url }),
    Artist.exists({ imageURL: url }),
    Playlist.exists({ imageURL: url }),
    User.exists({ imageURL: url }),
  ]);

  if (inSong || inAlbum || inArtist || inPlaylist || inUser) {
    return false;
  }
  return deleteCloudinaryAsset(url, "image");
};

module.exports = {
  uploadBufferToCloudinary,
  extractPublicId,
  deleteCloudinaryAsset,
  cleanupUnusedAsset,
  isCloudinaryUrl,
  isSafeMediaUrl,
};
