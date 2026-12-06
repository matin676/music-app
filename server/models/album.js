const mongoose = require("mongoose");

const albumSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    imageURL: {
      type: String,
      required: true,
      trim: true,
    },
    artist: {
      type: String,
      trim: true,
      default: "",
    },
    artistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "artist",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    releaseYear: {
      type: Number,
      min: 1900,
      max: 2100,
    },
  },
  { timestamps: true }
);

albumSchema.index({ name: 1 });
albumSchema.index({ artistId: 1 });
albumSchema.index({ createdAt: -1 });

module.exports = mongoose.model("album", albumSchema);
