/**
 * Idempotent migration script to convert legacy single-artist / single-genre
 * Song documents into multi-artist (`artists: [ObjectId]`) and multi-genre
 * (`genres: [String]`) arrays while keeping synced `artist`, `artistId`,
 * and `category` fields, plus syncing `PlayHistory.artistIds`.
 *
 * Usage:
 *   node scripts/migrateSongsMultiArtistGenre.js --dry-run
 *   node scripts/migrateSongsMultiArtistGenre.js --apply
 */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const Song = require("../models/song");
const Artist = require("../models/artist");
const PlayHistory = require("../models/playHistory");

function normalizeGenresList(rawList) {
  const flat = [];
  for (const entry of rawList) {
    if (!entry) continue;
    if (Array.isArray(entry)) {
      entry.forEach((v) => flat.push(v));
    } else if (typeof entry === "string") {
      entry.split(",").forEach((v) => flat.push(v));
    }
  }
  const seen = new Set();
  const result = [];
  for (const item of flat) {
    const clean = String(item || "").trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }
  return result;
}

function sameStringArray(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  return a.every((v, idx) => String(v) === String(b[idx]));
}

async function run({ apply = false } = {}) {
  const dbUri = process.env.DB_STRING;
  if (!dbUri) {
    throw new Error("DB_STRING is not configured in server/.env");
  }

  await mongoose.connect(dbUri, { serverSelectionTimeoutMS: 8000 });

  const [songs, artists, historyRows] = await Promise.all([
    Song.find({}).lean(),
    Artist.find({}).select("_id name").lean(),
    PlayHistory.find({}).select("_id song artistId artistIds").lean(),
  ]);

  const artistById = new Map(artists.map((a) => [String(a._id), a]));
  const artistByName = new Map();
  for (const artist of artists) {
    const key = String(artist.name || "").trim().toLowerCase();
    if (key && !artistByName.has(key)) {
      artistByName.set(key, artist);
    }
  }

  const flaggedRecords = [];
  const songBulkOps = [];
  const songArtistsMap = new Map();
  let alreadyUpToDateCount = 0;

  for (const song of songs) {
    const resolvedIds = [];
    const seenIds = new Set();

    const addId = (id) => {
      if (!id || !mongoose.Types.ObjectId.isValid(id)) return;
      const doc = artistById.get(String(id));
      if (!doc) return;
      const key = String(doc._id);
      if (!seenIds.has(key)) {
        seenIds.add(key);
        resolvedIds.push(doc._id);
      }
    };

    if (Array.isArray(song.artists)) {
      song.artists.forEach(addId);
    }
    if (song.artistId) {
      addId(song.artistId);
    }

    const legacyNames = Array.isArray(song.artist)
      ? song.artist
      : typeof song.artist === "string"
        ? song.artist.split(",")
        : [];
    const unresolvedNames = [];
    for (const rawName of legacyNames) {
      const clean = String(rawName || "").trim();
      if (!clean) continue;
      const matched = artistByName.get(clean.toLowerCase());
      if (matched) {
        addId(matched._id);
      } else {
        unresolvedNames.push(clean);
      }
    }

    if (resolvedIds.length === 0 || unresolvedNames.length > 0) {
      flaggedRecords.push({
        _id: String(song._id),
        name: song.name,
        reason:
          resolvedIds.length === 0
            ? "No valid Artist references resolved"
            : "Unresolved legacy artist names",
        unresolvedNames,
      });
    }

    const syncedArtistNames =
      resolvedIds.length > 0
        ? resolvedIds.map((id) => artistById.get(String(id)).name)
        : legacyNames.map((n) => String(n || "").trim()).filter(Boolean);

    const normalizedGenres = normalizeGenresList([
      song.genres,
      song.genre,
      song.category,
    ]);
    const finalGenres =
      normalizedGenres.length > 0 ? normalizedGenres : ["other"];

    songArtistsMap.set(String(song._id), {
      artistIds: resolvedIds,
      artistNames: syncedArtistNames,
    });

    const needsArtistsUpdate =
      !Array.isArray(song.artists) ||
      !sameStringArray(song.artists, resolvedIds);
    const needsArtistNamesUpdate =
      !Array.isArray(song.artist) ||
      !sameStringArray(song.artist, syncedArtistNames);
    const needsPrimaryIdUpdate =
      resolvedIds.length > 0 &&
      String(song.artistId || "") !== String(resolvedIds[0]);
    const needsGenresUpdate =
      !Array.isArray(song.genres) ||
      !sameStringArray(song.genres, finalGenres);
    const needsCategoryUpdate =
      !Array.isArray(song.category) ||
      !sameStringArray(song.category, finalGenres);

    if (
      !needsArtistsUpdate &&
      !needsArtistNamesUpdate &&
      !needsPrimaryIdUpdate &&
      !needsGenresUpdate &&
      !needsCategoryUpdate
    ) {
      alreadyUpToDateCount += 1;
      continue;
    }

    const $set = {};
    if (resolvedIds.length > 0) {
      $set.artists = resolvedIds;
      $set.artistId = resolvedIds[0];
    }
    if (syncedArtistNames.length > 0) {
      $set.artist = syncedArtistNames;
    }
    $set.genres = finalGenres;
    $set.category = finalGenres;

    songBulkOps.push({
      updateOne: {
        filter: { _id: song._id },
        update: { $set },
      },
    });
  }

  // Sync PlayHistory.artistIds cleanly from migrated song artists
  const historyBulkOps = [];
  for (const row of historyRows) {
    const songMeta = songArtistsMap.get(String(row.song));
    if (!songMeta || songMeta.artistIds.length === 0) continue;
    const needsUpdate =
      !Array.isArray(row.artistIds) ||
      !sameStringArray(row.artistIds, songMeta.artistIds);
    if (needsUpdate) {
      historyBulkOps.push({
        updateOne: {
          filter: { _id: row._id },
          update: {
            $set: {
              artistIds: songMeta.artistIds,
              artistId: songMeta.artistIds[0],
              artistNames: songMeta.artistNames,
            },
          },
        },
      });
    }
  }

  let migratedCount = 0;
  let playHistorySyncedCount = 0;

  if (apply) {
    if (songBulkOps.length > 0) {
      const res = await Song.collection.bulkWrite(songBulkOps);
      migratedCount = res.modifiedCount || 0;
    }
    if (historyBulkOps.length > 0) {
      const res = await PlayHistory.collection.bulkWrite(historyBulkOps);
      playHistorySyncedCount = res.modifiedCount || 0;
    }
  }

  const report = {
    mode: apply ? "apply" : "dry-run",
    totals: {
      songs: songs.length,
      playHistory: historyRows.length,
    },
    pendingMigrations: {
      songs: songBulkOps.length,
      playHistory: historyBulkOps.length,
    },
    alreadyUpToDateCount,
    ...(apply && {
      migratedCount,
      playHistorySyncedCount,
    }),
    flaggedCount: flaggedRecords.length,
    flaggedRecords,
  };

  console.log(JSON.stringify(report, null, 2));
  await mongoose.disconnect();
  return report;
}

if (require.main === module) {
  const apply = process.argv.includes("--apply");
  run({ apply }).catch(async (err) => {
    console.error("Migration failed:", err.message);
    try {
      await mongoose.disconnect();
    } catch {
      // ignore disconnect failures
    }
    process.exit(1);
  });
}

module.exports = { run };
