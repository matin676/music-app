const mongoose = require("mongoose");

const songSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    imageURL: {
      type: String,
      required: true,
    },
    songURL: {
      type: String,
      required: true,
    },
    album: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "album",
    },
    artists: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "artist",
        },
      ],
      required: true,
      validate: {
        validator: (val) => Array.isArray(val) && val.length > 0,
        message: "At least one artist is required",
      },
    },
    // Backwards-compatible denormalized names & primary ID kept synced from `artists`
    artist: {
      type: [String],
      default: [],
    },
    artistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "artist",
    },
    language: {
      type: String,
      required: true,
      trim: true,
      default: "Unknown",
    },
    genres: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
        },
      ],
      required: true,
      default: ["other"],
      validate: {
        validator: (val) =>
          Array.isArray(val) &&
          val.some((g) => typeof g === "string" && g.trim().length > 0),
        message: "At least one genre is required",
      },
    },
    // Backwards-compatible alias kept synced from `genres`
    category: {
      type: [String],
      default: ["other"],
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    duration: {
      type: Number, // in seconds
      min: 0,
    },
    // Detailed Metadata
    lyrics: {
      type: String,
      trim: true,
      default: "",
    },
    credits: {
      type: [String],
      default: [],
    },
    popularity: {
      type: Number,
      default: 0,
      min: 0,
    },
    bitrate: {
      type: Number,
    },
    format: {
      type: String,
    },
    playCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    mood: {
      type: [String],
      enum: [
        "happy",
        "sad",
        "energetic",
        "calm",
        "romance",
        "romantic",
        "party",
        "focus",
        "chill",
        "sleep",
        "workout",
      ],
      default: [],
    },
  },
  { timestamps: true },
);

// Indexes for frequent queries (trending, new arrivals, multi-artist/genre filters, text search)
songSchema.index({ isPublic: 1, playCount: -1 });
songSchema.index({ isPublic: 1, createdAt: -1 });
songSchema.index({ album: 1 });
songSchema.index({ artists: 1 });
songSchema.index({ artists: 1, playCount: -1 });
songSchema.index({ genres: 1 });
songSchema.index({ isPublic: 1, genres: 1, playCount: -1 });
songSchema.index({ artist: 1 });
songSchema.index({ category: 1 });
songSchema.index({ mood: 1 });
songSchema.index({ language: 1 });
songSchema.index({
  name: "text",
  artist: "text",
  category: "text",
});

module.exports = mongoose.model("song", songSchema);
