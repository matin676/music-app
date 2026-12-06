/**
 * Upload Middleware (Multer memoryStorage)
 *
 * Validates MIME types and file sizes in memory before streaming
 * directly to Cloudinary v2 via upload_stream.
 *
 * Exports:
 * - uploadImage: Single image upload middleware (max 10MB)
 * - uploadAudio: Single audio upload middleware (max 50MB)
 * - uploadSongFiles: Combined image + audio upload for songs
 */
const multer = require("multer");

const memoryStorage = multer.memoryStorage();

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_AUDIO_MIME = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/flac",
  "audio/x-flac",
  "audio/webm",
]);

/**
 * Single image upload middleware
 * Field name: "image"
 * Max file size: 10MB
 */
const uploadImage = multer({
  storage: memoryStorage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 10 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype?.toLowerCase())) {
      cb(null, true);
    } else {
      cb(
        new Error("Only JPEG, PNG, WebP, or GIF image files are allowed"),
        false,
      );
    }
  },
}).single("image");

/**
 * Single audio upload middleware
 * Field name: "audio"
 * Max file size: 50MB
 */
const uploadAudio = multer({
  storage: memoryStorage,
  limits: { fileSize: 50 * 1024 * 1024, files: 1, fields: 10 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_AUDIO_MIME.has(file.mimetype?.toLowerCase())) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Only MP3, WAV, OGG, M4A, AAC, FLAC, or WebM audio files are allowed",
        ),
        false,
      );
    }
  },
}).single("audio");

/**
 * Song files upload middleware (image + audio combined)
 * Field names: "image" (cover art) and "audio" (track)
 */
const uploadSongFiles = multer({
  storage: memoryStorage,
  limits: { fileSize: 50 * 1024 * 1024, files: 2, fields: 20 },
  fileFilter: (req, file, cb) => {
    const mime = file.mimetype?.toLowerCase();
    if (ALLOWED_IMAGE_MIME.has(mime) || ALLOWED_AUDIO_MIME.has(mime)) {
      cb(null, true);
    } else {
      cb(new Error("Only allowed image and audio file types are permitted"), false);
    }
  },
}).fields([
  { name: "image", maxCount: 1 },
  { name: "audio", maxCount: 1 },
]);

module.exports = {
  uploadImage,
  uploadAudio,
  uploadSongFiles,
};
