const mongoose = require("mongoose");

const playlistSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    imageURL: {
      type: String,
      required: true,
    },
    songs: [
      {
        songId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "song",
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Owner
    user: {
      type: String, // Firebase UID
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user", // Link to internal User ID if available
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    tags: {
      type: [String],
      default: [],
    },
    followers: [
      {
        type: String, // Firebase UIDs of followers
      },
    ],
    totalDuration: {
      type: Number,
      default: 0,
    },
    shareId: {
      type: String,
      unique: true,
      sparse: true, // Allow null values (not all playlists need share links)
    },
  },
  { timestamps: true },
);

// Indexes for efficient user and public playlist queries
playlistSchema.index({ user: 1, createdAt: -1 });
playlistSchema.index({ isPublic: 1, createdAt: -1 });
playlistSchema.index({ tags: 1 });

module.exports = mongoose.model("playlist", playlistSchema);
