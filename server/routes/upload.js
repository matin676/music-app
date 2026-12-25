/**
 * Upload Routes
 *
 * Dedicated endpoints for file uploads to Cloudinary v2.
 * Uses Multer memoryStorage + Cloudinary upload_stream for reliable uploads.
 *
 * POST   /api/upload/image  - Upload a single image
 * POST   /api/upload/audio  - Upload a single audio file (with duration extraction)
 * DELETE /api/upload/delete - Delete a Cloudinary asset by URL
 */
const router = require("express").Router();
const { uploadImage, uploadAudio } = require("../src/middleware/upload");
const {
  authenticate,
  requireAdmin,
  asyncHandler,
  uploadLimiter,
  writeLimiter,
} = require("../src/middleware");
const {
  uploadBufferToCloudinary,
  deleteCloudinaryAsset,
  isCloudinaryUrl,
  extractPublicId,
} = require("../src/utils/cloudinaryHelper");
const Song = require("../models/song");
const Album = require("../models/album");
const Artist = require("../models/artist");
const Playlist = require("../models/playlist");
const User = require("../models/user");
const ApiResponse = require("../src/utils/apiResponse");
const logger = require("../src/utils/logger");

/**
 * Run a Multer middleware inside a Promise so errors flow cleanly.
 */
const runMulter = (middleware, req, res) =>
  new Promise((resolve, reject) => {
    middleware(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

/**
 * @route   POST /api/upload/image
 * @desc    Upload a single image to Cloudinary
 * @access  Private (authenticated users)
 * @returns { secure_url, public_id }
 */
router.post(
  "/image",
  authenticate,
  uploadLimiter,
  asyncHandler(async (req, res) => {
    try {
      await runMulter(uploadImage, req, res);
    } catch (err) {
      logger.error("Image upload validation error:", err);
      return ApiResponse.validationError(
        res,
        null,
        err.message || "Image upload failed",
      );
    }

    if (!req.file?.buffer) {
      return ApiResponse.validationError(res, null, "No image file provided");
    }

    const result = await uploadBufferToCloudinary(req.file.buffer, {
      folder: "musicapp/images",
      resource_type: "image",
      transformation: [
        { width: 1000, crop: "limit" },
        { quality: "auto:good", fetch_format: "auto" },
      ],
    });

    return ApiResponse.success(
      res,
      {
        secure_url: result.secure_url,
        public_id: result.public_id,
      },
      "Image uploaded successfully",
    );
  }),
);

/**
 * @route   POST /api/upload/audio
 * @desc    Upload a single audio file to Cloudinary
 * @access  Private (authenticated users)
 * @returns { secure_url, public_id, duration }
 */
router.post(
  "/audio",
  authenticate,
  requireAdmin,
  uploadLimiter,
  asyncHandler(async (req, res) => {
    try {
      await runMulter(uploadAudio, req, res);
    } catch (err) {
      logger.error("Audio upload validation error:", err);
      return ApiResponse.validationError(
        res,
        null,
        err.message || "Audio upload failed",
      );
    }

    if (!req.file?.buffer) {
      return ApiResponse.validationError(res, null, "No audio file provided");
    }

    // Extract audio duration from buffer if available
    let duration = null;
    try {
      const { parseBuffer } = await import("music-metadata");
      const metadata = await parseBuffer(req.file.buffer, {
        mimeType: req.file.mimetype,
      });
      if (metadata?.format?.duration && isFinite(metadata.format.duration)) {
        duration = Math.round(metadata.format.duration);
      }
    } catch (metaErr) {
      logger.debug("Could not parse audio metadata:", metaErr.message);
    }

    const result = await uploadBufferToCloudinary(req.file.buffer, {
      folder: "musicapp/audio",
      resource_type: "video",
      format: "mp3",
      transformation: [{ bit_rate: "128k" }],
    });

    return ApiResponse.success(
      res,
      {
        secure_url: result.secure_url,
        public_id: result.public_id,
        duration:
          duration ?? (result.duration ? Math.round(result.duration) : null),
      },
      "Audio uploaded successfully",
    );
  }),
);

/**
 * @route   DELETE /api/upload/delete
 * @desc    Delete a Cloudinary asset by URL
 * @access  Private (authenticated users)
 * @body    { url: string, resourceType?: "image" | "video" }
 */
router.delete(
  "/delete",
  authenticate,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const { url, resourceType = "image" } = req.body;

    if (!url || typeof url !== "string") {
      return ApiResponse.validationError(res, null, "URL is required");
    }

    if (!["image", "video"].includes(resourceType)) {
      return ApiResponse.validationError(
        res,
        null,
        "Invalid resourceType. Must be 'image' or 'video'",
      );
    }

    if (!isCloudinaryUrl(url)) {
      return ApiResponse.success(res, null, "Asset removed from reference");
    }

    const isAdmin = req.user?.role === "admin";
    if (!isAdmin) {
      if (resourceType !== "image") {
        return ApiResponse.forbidden(
          res,
          "Only administrators may delete audio assets",
        );
      }

      const publicId = extractPublicId(url);
      if (!publicId || !publicId.startsWith("musicapp/images/")) {
        return ApiResponse.forbidden(
          res,
          "You do not have permission to delete this asset",
        );
      }

      // Prevent deleting any catalog image or another user's profile/playlist asset
      const [inSong, inAlbum, inArtist, otherPlaylist, otherUser] =
        await Promise.all([
          Song.exists({ imageURL: url }),
          Album.exists({ imageURL: url }),
          Artist.exists({ imageURL: url }),
          Playlist.exists({
            imageURL: url,
            ...(req.user?._id && { user: { $ne: req.user._id } }),
          }),
          User.exists({
            imageURL: url,
            ...(req.user?._id && { _id: { $ne: req.user._id } }),
          }),
        ]);

      if (inSong || inAlbum || inArtist || otherPlaylist || otherUser) {
        return ApiResponse.forbidden(
          res,
          "You do not have permission to delete a referenced asset",
        );
      }
    }

    const deleted = await deleteCloudinaryAsset(url, resourceType);

    return ApiResponse.success(
      res,
      { deleted },
      deleted ? "Asset deleted successfully" : "Asset removal acknowledged",
    );
  }),
);

module.exports = router;
