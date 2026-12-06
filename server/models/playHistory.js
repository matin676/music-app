/**
 * Play History / Stream Event Model
 *
 * Tracks authenticated user playback events with timestamps, song reference,
 * and denormalized artist identifiers for fast "Recently Played",
 * analytics charts, and 30-day unique monthly listener aggregations.
 */
const mongoose = require("mongoose");

const playHistorySchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      index: true,
    },
    song: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "song",
      required: true,
    },
    artistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "artist",
    },
    artistIds: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "artist",
        },
      ],
      default: [],
    },
    artistNames: {
      type: [String],
      default: [],
    },
    playedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

// Compound indexes for user history, chart activity, and monthly listener aggregations
playHistorySchema.index({ user: 1, playedAt: -1 });
playHistorySchema.index({ artistId: 1, playedAt: -1 });
playHistorySchema.index({ artistIds: 1, playedAt: -1 });
playHistorySchema.index({ artistNames: 1, playedAt: -1 });
playHistorySchema.index({ playedAt: -1 });

// Limit history per user to prevent unbounded growth (keep last 500 plays)
playHistorySchema.statics.addPlay = async function (
  userId,
  songOrId,
  meta = {},
) {
  const songId = songOrId?._id || songOrId;
  const rawArtistIds = Array.isArray(meta.artistIds)
    ? meta.artistIds
    : Array.isArray(songOrId?.artists)
      ? songOrId.artists.map((a) => (typeof a === "object" ? a?._id : a))
      : [];
  const primaryArtistId = meta.artistId || songOrId?.artistId || rawArtistIds[0];
  const artistIds = Array.from(
    new Set(
      [...rawArtistIds, primaryArtistId]
        .filter((id) => id && mongoose.Types.ObjectId.isValid(id))
        .map((id) => String(id)),
    ),
  ).map((id) => new mongoose.Types.ObjectId(id));

  const rawArtists =
    meta.artistNames ||
    (Array.isArray(songOrId?.artists) &&
    songOrId.artists.some((a) => typeof a === "object" && a?.name)
      ? songOrId.artists.map((a) => a?.name)
      : songOrId?.artist) ||
    [];
  const artistNames = Array.isArray(rawArtists)
    ? rawArtists.map((a) => (typeof a === "object" ? a?.name : a)).filter(Boolean)
    : rawArtists
      ? [String(rawArtists)]
      : [];

  const play = await this.create({
    user: userId,
    song: songId,
    ...(artistIds[0] && { artistId: artistIds[0] }),
    artistIds,
    artistNames,
  });

  const count = await this.countDocuments({ user: userId });
  if (count > 500) {
    const oldest = await this.find({ user: userId })
      .sort({ playedAt: 1 })
      .limit(count - 500)
      .select("_id");
    await this.deleteMany({ _id: { $in: oldest.map((p) => p._id) } });
  }

  return play;
};

module.exports = mongoose.model("playHistory", playHistorySchema);
