/**
 * Audit and Backfill Script for Songs, Artists, and Albums.
 *
 * Default mode (--dry-run):
 *   Inspects every Song, Artist, and Album document in MongoDB, detects
 *   missing/null/empty fields and broken references, computes exact safe
 *   backfills without modifying the database, and prints a detailed report.
 *
 * Apply mode (--apply):
 *   Persists non-destructive backfills (never overwriting valid existing values)
 *   and reports any remaining records requiring manual review (e.g. missing
 *   artwork, missing audio URL, missing duration, or missing artist bio).
 *
 * Usage:
 *   node scripts/backfillCatalog.js --dry-run
 *   node scripts/backfillCatalog.js --apply
 */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const Song = require("../models/song");
const Artist = require("../models/artist");
const Album = require("../models/album");

const isBlank = (val) =>
  val === undefined || val === null || (typeof val === "string" && val.trim() === "");

async function resolveAudioDurationFromUrl(url) {
  if (!url || typeof url !== "string") return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok || !response.body) {
      clearTimeout(timer);
      return null;
    }
    const mimeType = response.headers.get("content-type") || "audio/mpeg";
    const sizeHeader = response.headers.get("content-length");
    const size = sizeHeader ? Number(sizeHeader) : undefined;
    const { parseWebStream } = await import("music-metadata");
    const metadata = await parseWebStream(response.body, {
      mimeType,
      ...(Number.isFinite(size) && { size }),
    });
    clearTimeout(timer);
    if (response.body.locked) {
      // already consumed/cancelled by parser
    } else {
      response.body.cancel().catch(() => {});
    }
    const secs = metadata?.format?.duration;
    return typeof secs === "number" && Number.isFinite(secs) && secs > 0
      ? Math.round(secs)
      : null;
  } catch {
    return null;
  }
}

async function run({ apply = false, fetchDurations = apply } = {}) {
  const dbUri = process.env.DB_STRING;
  if (!dbUri) {
    throw new Error("DB_STRING is not configured in server/.env");
  }

  await mongoose.connect(dbUri, { serverSelectionTimeoutMS: 8000 });

  const [songs, artists, albums] = await Promise.all([
    Song.find({}).lean(),
    Artist.find({}).lean(),
    Album.find({}).lean(),
  ]);

  const artistById = new Map(artists.map((a) => [String(a._id), a]));
  const artistByName = new Map();
  for (const a of artists) {
    const key = String(a.name || "").trim().toLowerCase();
    if (key && !artistByName.has(key)) {
      artistByName.set(key, a);
    }
  }

  const albumById = new Map(albums.map((al) => [String(al._id), al]));
  const albumByName = new Map();
  for (const al of albums) {
    const key = String(al.name || "").trim().toLowerCase();
    if (key && !albumByName.has(key)) {
      albumByName.set(key, al);
    }
  }

  const manualReview = {
    songsMissingArtwork: [],
    songsMissingAudio: [],
    songsMissingDuration: [],
    songsWithUnresolvedAlbum: [],
    songsWithUnresolvedArtistId: [],
    artistsMissingArtwork: [],
    artistsMissingBio: [],
    albumsMissingArtwork: [],
    albumsMissingArtist: [],
  };

  const songFieldCounts = {
    artist: 0,
    artistId: 0,
    albumNormalized: 0,
    language: 0,
    category: 0,
    mood: 0,
    isPublic: 0,
    playCount: 0,
    popularity: 0,
    duration: 0,
    imageURL: 0,
    songURL: 0,
  };

  const songBulkOps = [];

  for (const song of songs) {
    const $set = {};
    const $unset = {};

    // Artist array normalization
    const currentArtists = Array.isArray(song.artist)
      ? song.artist.map((s) => String(s || "").trim()).filter(Boolean)
      : typeof song.artist === "string" && song.artist.trim()
        ? song.artist.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

    if (currentArtists.length === 0) {
      songFieldCounts.artist += 1;
      $set.artist = ["Unknown"];
    } else if (!Array.isArray(song.artist)) {
      songFieldCounts.artist += 1;
      $set.artist = currentArtists;
    }

    // ArtistId link from primary artist name
    const primaryArtistName = (currentArtists[0] || "").trim().toLowerCase();
    const matchedArtist =
      (song.artistId && artistById.get(String(song.artistId))) ||
      (primaryArtistName && artistByName.get(primaryArtistName)) ||
      null;

    if (!song.artistId || !artistById.has(String(song.artistId))) {
      songFieldCounts.artistId += 1;
      if (matchedArtist) {
        $set.artistId = matchedArtist._id;
      } else {
        manualReview.songsWithUnresolvedArtistId.push({
          _id: String(song._id),
          name: song.name,
          artist: currentArtists,
        });
      }
    }

    // Album reference normalization (ObjectId ref vs legacy string name)
    if (song.album !== undefined && song.album !== null) {
      const albumRaw = String(song.album).trim();
      if (albumRaw === "") {
        songFieldCounts.albumNormalized += 1;
        $unset.album = "";
      } else if (mongoose.Types.ObjectId.isValid(albumRaw)) {
        if (!albumById.has(albumRaw)) {
          manualReview.songsWithUnresolvedAlbum.push({
            _id: String(song._id),
            name: song.name,
            albumRef: albumRaw,
          });
        }
      } else {
        const matchedAlbum = albumByName.get(albumRaw.toLowerCase());
        if (matchedAlbum) {
          songFieldCounts.albumNormalized += 1;
          $set.album = matchedAlbum._id;
        } else {
          manualReview.songsWithUnresolvedAlbum.push({
            _id: String(song._id),
            name: song.name,
            albumName: albumRaw,
          });
        }
      }
    }

    if (isBlank(song.language)) {
      songFieldCounts.language += 1;
      $set.language = "Unknown";
    }

    const currentCats = Array.isArray(song.category)
      ? song.category.map((c) => String(c || "").trim()).filter(Boolean)
      : typeof song.category === "string" && song.category.trim()
        ? song.category.split(",").map((c) => c.trim()).filter(Boolean)
        : [];

    if (currentCats.length === 0) {
      songFieldCounts.category += 1;
      $set.category = ["Other"];
    } else if (!Array.isArray(song.category)) {
      songFieldCounts.category += 1;
      $set.category = currentCats;
    }

    if (!Array.isArray(song.mood)) {
      songFieldCounts.mood += 1;
      $set.mood = typeof song.mood === "string" && song.mood.trim()
        ? [song.mood.trim()]
        : [];
    }

    if (typeof song.isPublic !== "boolean") {
      songFieldCounts.isPublic += 1;
      $set.isPublic = true;
    }

    if (typeof song.playCount !== "number" || !Number.isFinite(song.playCount)) {
      songFieldCounts.playCount += 1;
      $set.playCount = 0;
    }

    if (typeof song.popularity !== "number" || !Number.isFinite(song.popularity)) {
      songFieldCounts.popularity += 1;
      $set.popularity =
        typeof song.playCount === "number" && Number.isFinite(song.playCount)
          ? song.playCount
          : 0;
    }

    if (typeof song.duration !== "number" || song.duration <= 0) {
      songFieldCounts.duration += 1;
      let resolvedDuration = null;
      if (fetchDurations && !isBlank(song.songURL)) {
        resolvedDuration = await resolveAudioDurationFromUrl(song.songURL);
      }
      if (resolvedDuration) {
        $set.duration = resolvedDuration;
      } else {
        manualReview.songsMissingDuration.push({
          _id: String(song._id),
          name: song.name,
        });
      }
    }

    if (isBlank(song.imageURL)) {
      songFieldCounts.imageURL += 1;
      manualReview.songsMissingArtwork.push({
        _id: String(song._id),
        name: song.name,
      });
    }

    if (isBlank(song.songURL)) {
      songFieldCounts.songURL += 1;
      manualReview.songsMissingAudio.push({
        _id: String(song._id),
        name: song.name,
      });
    }

    if (Object.keys($set).length > 0 || Object.keys($unset).length > 0) {
      const update = {};
      if (Object.keys($set).length > 0) update.$set = $set;
      if (Object.keys($unset).length > 0) update.$unset = $unset;
      songBulkOps.push({
        updateOne: { filter: { _id: song._id }, update },
      });
    }
  }

  // Artists audit & backfill
  const artistFieldCounts = {
    imageURL: 0,
    twitter: 0,
    instagram: 0,
    description: 0,
    spotifyId: 0,
    verified: 0,
    legacyMetricsRemoved: 0,
  };
  const artistBulkOps = [];

  for (const artist of artists) {
    const $set = {};
    const $unset = {};

    if (isBlank(artist.imageURL)) {
      artistFieldCounts.imageURL += 1;
      manualReview.artistsMissingArtwork.push({
        _id: String(artist._id),
        name: artist.name,
      });
    }
    if (artist.twitter === undefined || artist.twitter === null) {
      artistFieldCounts.twitter += 1;
      $set.twitter = "";
    }
    if (artist.instagram === undefined || artist.instagram === null) {
      artistFieldCounts.instagram += 1;
      $set.instagram = "";
    }
    if (isBlank(artist.description)) {
      artistFieldCounts.description += 1;
      if (artist.description === undefined || artist.description === null) {
        $set.description = "";
      }
      manualReview.artistsMissingBio.push({
        _id: String(artist._id),
        name: artist.name,
      });
    }
    if (artist.spotifyId === undefined || artist.spotifyId === null) {
      artistFieldCounts.spotifyId += 1;
      $set.spotifyId = "";
    }
    if (typeof artist.verified !== "boolean") {
      artistFieldCounts.verified += 1;
      $set.verified = false;
    }

    if (
      artist.monthlyListeners !== undefined ||
      artist.followers !== undefined ||
      artist.followersCount !== undefined
    ) {
      artistFieldCounts.legacyMetricsRemoved += 1;
      $unset.monthlyListeners = "";
      $unset.followers = "";
      $unset.followersCount = "";
    }

    if (Object.keys($set).length > 0 || Object.keys($unset).length > 0) {
      const update = {};
      if (Object.keys($set).length > 0) update.$set = $set;
      if (Object.keys($unset).length > 0) update.$unset = $unset;
      artistBulkOps.push({
        updateOne: { filter: { _id: artist._id }, update },
      });
    }
  }

  // Group songs by album for Album backfills
  const songsByAlbumId = new Map();
  for (const song of songs) {
    if (!song.album) continue;
    const raw = String(song.album).trim();
    const resolvedAlbum = mongoose.Types.ObjectId.isValid(raw)
      ? albumById.get(raw)
      : albumByName.get(raw.toLowerCase());
    if (!resolvedAlbum) continue;
    const key = String(resolvedAlbum._id);
    if (!songsByAlbumId.has(key)) songsByAlbumId.set(key, []);
    songsByAlbumId.get(key).push(song);
  }

  const albumFieldCounts = {
    imageURL: 0,
    artist: 0,
    artistId: 0,
    description: 0,
    releaseYear: 0,
  };
  const albumBulkOps = [];

  for (const album of albums) {
    const $set = {};
    const linkedSongs = songsByAlbumId.get(String(album._id)) || [];

    if (isBlank(album.imageURL)) {
      albumFieldCounts.imageURL += 1;
      manualReview.albumsMissingArtwork.push({
        _id: String(album._id),
        name: album.name,
      });
    }

    // Derive artist & artistId from linked songs when missing
    if (isBlank(album.artist)) {
      albumFieldCounts.artist += 1;
      const artistFreq = new Map();
      for (const s of linkedSongs) {
        const primary = Array.isArray(s.artist) ? s.artist[0] : s.artist;
        if (primary && String(primary).trim() && primary !== "Unknown") {
          const name = String(primary).trim();
          artistFreq.set(name, (artistFreq.get(name) || 0) + 1);
        }
      }
      const topArtist = Array.from(artistFreq.entries()).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0];

      if (topArtist) {
        $set.artist = topArtist;
        const matched = artistByName.get(topArtist.toLowerCase());
        if (matched && !album.artistId) {
          $set.artistId = matched._id;
        }
      } else {
        manualReview.albumsMissingArtist.push({
          _id: String(album._id),
          name: album.name,
        });
      }
    } else if (!album.artistId) {
      const matched = artistByName.get(String(album.artist).trim().toLowerCase());
      if (matched) {
        albumFieldCounts.artistId += 1;
        $set.artistId = matched._id;
      }
    }

    if (album.description === undefined || album.description === null) {
      albumFieldCounts.description += 1;
      $set.description = "";
    }

    if (typeof album.releaseYear !== "number" || !Number.isFinite(album.releaseYear)) {
      albumFieldCounts.releaseYear += 1;
      const timestamps = linkedSongs
        .map((s) => s.createdAt)
        .filter(Boolean)
        .map((d) => new Date(d).getUTCFullYear())
        .filter((y) => Number.isFinite(y));
      const derivedYear =
        timestamps.length > 0
          ? Math.min(...timestamps)
          : album.createdAt
            ? new Date(album.createdAt).getUTCFullYear()
            : new Date().getUTCFullYear();
      $set.releaseYear = derivedYear;
    }

    if (Object.keys($set).length > 0) {
      albumBulkOps.push({
        updateOne: { filter: { _id: album._id }, update: { $set } },
      });
    }
  }

  let applied = { songs: 0, artists: 0, albums: 0 };
  if (apply) {
    if (songBulkOps.length > 0) {
      const res = await Song.collection.bulkWrite(songBulkOps);
      applied.songs = res.modifiedCount || 0;
    }
    if (artistBulkOps.length > 0) {
      const res = await Artist.collection.bulkWrite(artistBulkOps);
      applied.artists = res.modifiedCount || 0;
    }
    if (albumBulkOps.length > 0) {
      const res = await Album.collection.bulkWrite(albumBulkOps);
      applied.albums = res.modifiedCount || 0;
    }
  }

  const report = {
    mode: apply ? "apply" : "dry-run",
    totals: {
      songs: songs.length,
      artists: artists.length,
      albums: albums.length,
    },
    missingOrLegacyDetected: {
      songs: songFieldCounts,
      artists: artistFieldCounts,
      albums: albumFieldCounts,
    },
    pendingBulkOperations: {
      songs: songBulkOps.length,
      artists: artistBulkOps.length,
      albums: albumBulkOps.length,
    },
    ...(apply ? { modifiedCounts: applied } : {}),
    manualReview,
  };

  console.log(JSON.stringify(report, null, 2));
  await mongoose.disconnect();
  return report;
}

if (require.main === module) {
  const apply = process.argv.includes("--apply");
  run({ apply }).catch(async (err) => {
    console.error("Backfill script failed:", err.message);
    try {
      await mongoose.disconnect();
    } catch {
      // ignore disconnect failures
    }
    process.exit(1);
  });
}

module.exports = { run };
