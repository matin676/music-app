const mongoose = require("mongoose");

const UserSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    imageURL: {
      type: String,
      default: "",
    },
    user_id: {
      type: String, // Firebase UID
      required: true,
      unique: true,
    },
    email_verified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ["member", "user", "admin", "artist"],
      default: "member",
    },
    auth_time: {
      type: String,
    },
    // Library
    likedSongs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "song",
      },
    ],
    savedPlaylists: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "playlist",
      },
    ],
    followedArtists: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "artist",
      },
    ],
    // Activity
    history: [
      {
        song: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "song",
        },
        playedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Settings
    preferences: {
      theme: { type: String, default: "dark" },
      // Onboarding
      genres: [{ type: String }],
    },
  },
  { timestamps: true },
);

UserSchema.index({ email: 1 });
UserSchema.index({ role: 1, createdAt: -1 });
UserSchema.index({ followedArtists: 1 });

module.exports = mongoose.model("user", UserSchema);
