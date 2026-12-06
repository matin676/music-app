/**
 * One-time & idempotent database statistics reconciliation script.
 *
 * Usage:
 *   cd server && npm run reconcile:db
 *
 * Actions performed:
 *   1. Migrates any legacy `favouriteArtists` entries on User documents into
 *      `followedArtists` and unsets the obsolete field.
 *   2. Removes any legacy static `monthlyListeners` / `followers` / `followersCount`
 *      properties stored directly on Artist documents (computed live instead).
 *   3. Backfills `artistId` and `artistNames` on PlayHistory records using Song
 *      records so 30-day listener aggregations remain fast and accurate.
 *   4. Recomputes `Playlist.totalDuration` from real track `duration` values.
 */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const User = require("../models/user");
const Artist = require("../models/artist");
const Song = require("../models/song");
const Playlist = require("../models/playlist");
const PlayHistory = require("../models/playHistory");

function parseDurationSeconds(value) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return 0;
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return Math.round(Number(trimmed));
    }
    const parts = trimmed.split(":").map((part) => Number(part));
    if (parts.every((n) => Number.isFinite(n) && n >= 0)) {
      if (parts.length === 2) {
        return Math.round(parts[0] * 60 + parts[1]);
      }
      if (parts.length === 3) {
        return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
      }
    }
  }
  return 0;
}

async function reconcileUsers() {
  const legacyUsers = await User.collection
    .find({ favouriteArtists: { $exists: true } })
    .toArray();

  let migratedCount = 0;
  for (const doc of legacyUsers) {
    const existing = Array.isArray(doc.followedArtists)
      ? doc.followedArtists.map((id) => String(id))
      : [];
    const legacy = Array.isArray(doc.favouriteArtists)
      ? doc.favouriteArtists.map((id) => String(id))
      : [];
    const merged = Array.from(new Set([...existing, ...legacy]))
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    await User.collection.updateOne(
      { _id: doc._id },
      {
        $set: { followedArtists: merged },
        $unset: { favouriteArtists: "" },
      },
    );
    migratedCount += 1;
  }

  return migratedCount;
}

async function cleanArtistLegacyMetrics() {
  const result = await Artist.collection.updateMany(
    {
      $or: [
        { monthlyListeners: { $exists: true } },
        { followers: { $exists: true } },
        { followersCount: { $exists: true } },
      ],
    },
    {
      $unset: {
        monthlyListeners: "",
        followers: "",
        followersCount: "",
      },
    },
  );
  return result.modifiedCount || 0;
}

async function backfillPlayHistory() {
  const candidates = await PlayHistory.find({
    $or: [
      { artistNames: { $exists: false } },
      { artistNames: { $size: 0 } },
    ],
  })
    .select("_id songId artistId artistNames")
    .lean();

  if (candidates.length === 0) return 0;

  const songIds = Array.from(
    new Set(candidates.map((entry) => entry.songId).filter(Boolean).map(String)),
  );
  const songs = await Song.find({ _id: { $in: songIds } })
    .select("_id artist artistId")
    .lean();
  const songMap = new Map(songs.map((s) => [String(s._id), s]));

  let updated = 0;
  const bulkOps = [];
  for (const entry of candidates) {
    const song = songMap.get(String(entry.songId));
    if (!song) continue;
    const artistNames = Array.isArray(song.artist)
      ? song.artist.filter(Boolean)
      : song.artist
        ? [song.artist]
        : [];
    const updateFields = {};
    if (artistNames.length > 0) {
      updateFields.artistNames = artistNames;
    }
    if (!entry.artistId && song.artistId) {
      updateFields.artistId = song.artistId;
    }
    if (Object.keys(updateFields).length > 0) {
      bulkOps.push({
        updateOne: {
          filter: { _id: entry._id },
          update: { $set: updateFields },
        },
      });
      updated += 1;
    }
  }

  if (bulkOps.length > 0) {
    await PlayHistory.bulkWrite(bulkOps);
  }
  return updated;
}

async function reconcilePlaylists() {
  const playlists = await Playlist.find({}).select("_id songs totalDuration").lean();
  if (playlists.length === 0) return 0;

  const allSongIds = Array.from(
    new Set(
      playlists.flatMap((pl) =>
        (pl.songs || []).map((item) => item?.songId).filter(Boolean).map(String),
      ),
    ),
  );

  const songs = await Song.find({ _id: { $in: allSongIds } })
    .select("_id duration")
    .lean();
  const durationMap = new Map(
    songs.map((s) => [String(s._id), parseDurationSeconds(s.duration)]),
  );

  let updated = 0;
  for (const pl of playlists) {
    const computedDuration = (pl.songs || []).reduce((sum, item) => {
      const id = item?.songId ? String(item.songId) : null;
      return sum + (id ? durationMap.get(id) || 0 : 0);
    }, 0);

    if (pl.totalDuration !== computedDuration) {
      await Playlist.updateOne(
        { _id: pl._id },
        { $set: { totalDuration: computedDuration } },
      );
      updated += 1;
    }
  }
  return updated;
}

async function run() {
  const dbUri = process.env.DB_STRING;
  if (!dbUri) {
    console.error("Missing DB_STRING environment variable in server/.env");
    process.exit(1);
  }

  await mongoose.connect(dbUri);
  console.log("Connected to MongoDB for stats reconciliation.");

  const [usersMigrated, artistsCleaned, historyUpdated, playlistsUpdated] =
    await Promise.all([
      reconcileUsers(),
      cleanArtistLegacyMetrics(),
      backfillPlayHistory(),
      reconcilePlaylists(),
    ]);

  console.log(
    JSON.stringify(
      {
        usersMigrated,
        artistsCleaned,
        historyUpdated,
        playlistsUpdated,
      },
      null,
      2,
    ),
  );

  await mongoose.disconnect();
  console.log("Reconciliation complete.");
}

run().catch(async (err) => {
  console.error("Reconciliation failed:", err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
