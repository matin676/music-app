/**
 * Song Controller
 *
 * Handles HTTP request/response for song operations.
 * Delegates business logic to SongService.
 */
const mongoose = require("mongoose");
const NodeCache = require("node-cache");
const songService = require("../services/song.service");
const ApiResponse = require("../utils/apiResponse");
const { invalidate } = require("../utils/cache");
const Album = require("../../models/album");
const Artist = require("../../models/artist");
const Song = require("../../models/song");
const { cleanupUnusedAsset } = require("../utils/cloudinaryHelper");

// Short replay-window dedup (15s) to prevent accidental seek/double-mount inflation
const recentPlayDedup = new NodeCache({ stdTTL: 15, checkperiod: 30, useClones: false });

const toStringArray = (val, fallback = []) => {
  if (!val) return fallback;
  if (Array.isArray(val)) return val.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof val === "string") {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return fallback;
};

const resolveAlbumField = async (album) => {
  if (!album || album === "Unknown") return undefined;
  if (mongoose.Types.ObjectId.isValid(album)) return album;
  const escaped = String(album)
    .trim()
    .slice(0, 200)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const found = await Album.findOne({
    name: { $regex: new RegExp(`^${escaped}$`, "i") },
  })
    .select("_id")
    .lean();
  return found ? found._id : undefined;
};

const normalizeGenres = (rawGenres, fallback = []) => {
  const arr = toStringArray(rawGenres, fallback);
  const seen = new Set();
  const normalized = [];
  for (const item of arr) {
    const clean = item.toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    normalized.push(clean);
  }
  return normalized;
};

const resolveArtistsPayload = async ({ artists, artist, artistId }) => {
  const orderedIds = [];
  const seenIds = new Set();
  const idCandidates = [];

  if (Array.isArray(artists)) {
    for (const raw of artists) {
      const idStr = typeof raw === "object" && raw !== null ? raw._id : raw;
      if (idStr && mongoose.Types.ObjectId.isValid(idStr)) {
        idCandidates.push(String(idStr));
      } else if (idStr) {
        return { error: `Invalid artist ID: ${idStr}` };
      }
    }
  }
  if (idCandidates.length === 0 && artistId && mongoose.Types.ObjectId.isValid(artistId)) {
    idCandidates.push(String(artistId));
  }

  if (idCandidates.length > 0) {
    const foundDocs = await Artist.find({ _id: { $in: idCandidates } })
      .select("_id name")
      .lean();
    const docMap = new Map(foundDocs.map((d) => [String(d._id), d]));

    const missingIds = idCandidates.filter((id) => !docMap.has(id));
    if (missingIds.length > 0) {
      return { error: `Unknown artist ID(s): ${missingIds.join(", ")}` };
    }

    for (const id of idCandidates) {
      if (!seenIds.has(id)) {
        seenIds.add(id);
        orderedIds.push(docMap.get(id));
      }
    }
    return {
      artistIds: orderedIds.map((d) => d._id),
      artistNames: orderedIds.map((d) => d.name),
      primaryArtistId: orderedIds[0]._id,
    };
  }

  // Legacy fallback: resolve artist names when `artists` ObjectIds weren't supplied
  const names = toStringArray(artist, []);
  if (names.length === 0) {
    return { error: "At least one artist is required" };
  }

  for (const name of names) {
    const escaped = String(name)
      .trim()
      .slice(0, 200)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const found = await Artist.findOne({
      name: { $regex: new RegExp(`^${escaped}$`, "i") },
    })
      .select("_id name")
      .lean();
    if (found && !seenIds.has(String(found._id))) {
      seenIds.add(String(found._id));
      orderedIds.push(found);
    }
  }

  if (orderedIds.length === 0) {
    return { error: "Selected artist(s) not found in catalog" };
  }

  return {
    artistIds: orderedIds.map((d) => d._id),
    artistNames: orderedIds.map((d) => d.name),
    primaryArtistId: orderedIds[0]._id,
  };
};

/**
 * @route   GET /api/songs/getone/:id
 * @desc    Get a single song by ID
 * @access  Public
 */
const getOne = async (req, res) => {
  const song = await songService.getById(req.params.id);

  if (!song || (song.isPublic === false && req.user?.role !== "admin")) {
    return ApiResponse.notFound(res, "Song not found");
  }

  return ApiResponse.success(res, song, "Song retrieved successfully");
};

/**
 * @route   GET /api/songs/getall
 * @desc    Get all songs with search, filter, sort, and pagination
 * @access  Public
 */
const getAll = async (req, res) => {
  const {
    search,
    genre,
    genres,
    genreMatch,
    artist,
    artistId,
    language,
    album,
    sort,
    isPublic,
    page,
    limit,
    mood,
  } = req.query;

  // Enforce public visibility for non-admin callers
  const effectiveIsPublic = req.user?.role === "admin" ? isPublic : true;

  const result = await songService.getAll({
    search,
    genre,
    genres,
    genreMatch,
    artist,
    artistId,
    language,
    album,
    mood,
    sort,
    isPublic: effectiveIsPublic,
    page,
    limit,
  });

  return ApiResponse.success(res, result, "Songs retrieved successfully");
};

/**
 * @route   GET /api/songs/stats
 * @desc    Get aggregated stats
 * @access  Public
 */
const getStats = async (req, res) => {
  const stats = await songService.getStats();
  return ApiResponse.success(res, stats, "Stats retrieved successfully");
};

/**
 * @route   GET /api/songs/moods
 * @desc    Get all available moods with counts
 * @access  Public
 */
const getMoods = async (req, res) => {
  // Mood definitions (could be moved to config)
  const MOODS = [
    {
      id: "happy",
      icon: "😊",
      color: "#facc15",
      gradient: "from-yellow-400 to-orange-400",
    },
    {
      id: "sad",
      icon: "😢",
      color: "#60a5fa",
      gradient: "from-blue-400 to-blue-600",
    },
    {
      id: "energetic",
      icon: "🔥",
      color: "#f87171",
      gradient: "from-red-400 to-orange-500",
    },
    {
      id: "calm",
      icon: "🧘",
      color: "#4ade80",
      gradient: "from-green-400 to-teal-400",
    },
    {
      id: "romantic",
      icon: "💕",
      color: "#f472b6",
      gradient: "from-pink-400 to-rose-400",
    },
    {
      id: "party",
      icon: "🎉",
      color: "#a855f7",
      gradient: "from-purple-400 to-violet-500",
    },
    {
      id: "focus",
      icon: "🎯",
      color: "#38bdf8",
      gradient: "from-sky-400 to-cyan-400",
    },
    {
      id: "chill",
      icon: "🌊",
      color: "#22d3d1",
      gradient: "from-cyan-400 to-teal-400",
    },
  ];

  const moodCounts = await songService.getMoodCounts();
  const countMap = {};
  moodCounts.forEach((m) => (countMap[m._id] = m.count));

  const moodsWithCounts = MOODS.map((m) => ({
    ...m,
    count: countMap[m.id] || 0,
  }));

  return ApiResponse.success(
    res,
    moodsWithCounts,
    "Moods retrieved successfully",
  );
};

/**
 * @route   GET /api/songs/mood/:mood
 * @desc    Get songs by specific mood
 * @access  Public
 */
const getByMood = async (req, res) => {
  const { mood } = req.params;
  const { page, limit } = req.query;

  const result = await songService.getByMood(mood, { page, limit });

  return ApiResponse.success(
    res,
    result,
    `Songs for mood "${mood}" retrieved successfully`,
  );
};

/**
 * @route   POST /api/songs/save
 * @desc    Create a new song (Admin only)
 * @access  Private/Admin
 */
const create = async (req, res) => {
  const {
    name,
    imageURL,
    songURL,
    album,
    artists,
    artist,
    artistId,
    language,
    genres,
    category,
    mood,
    lyrics,
    credits,
    duration,
    isPublic,
  } = req.body;

  if (!name || !imageURL || !songURL) {
    return ApiResponse.validationError(
      res,
      null,
      "Name, imageURL, and songURL are required",
    );
  }

  const [resolvedAlbum, artistResolution] = await Promise.all([
    resolveAlbumField(album),
    resolveArtistsPayload({ artists, artist, artistId }),
  ]);

  if (artistResolution.error) {
    return ApiResponse.validationError(res, null, artistResolution.error);
  }

  const normalizedGenres = normalizeGenres(genres ?? category, ["other"]);
  if (normalizedGenres.length === 0) {
    return ApiResponse.validationError(
      res,
      null,
      "At least one genre is required",
    );
  }

  const moodArray = toStringArray(mood, []);
  const creditsArray = toStringArray(credits, []);

  const songData = {
    name: String(name).trim(),
    imageURL,
    songURL,
    ...(resolvedAlbum && { album: resolvedAlbum }),
    artists: artistResolution.artistIds,
    artist: artistResolution.artistNames,
    artistId: artistResolution.primaryArtistId,
    language: language ? String(language).trim() : "Unknown",
    genres: normalizedGenres,
    category: normalizedGenres,
    mood: moodArray,
    ...(lyrics !== undefined && { lyrics: String(lyrics).trim() }),
    ...(credits !== undefined && { credits: creditsArray }),
    ...(duration !== undefined &&
      duration !== null &&
      Number.isFinite(Number(duration)) && {
        duration: Math.round(Number(duration)),
      }),
    isPublic: isPublic !== false,
  };

  const savedSong = await songService.create(songData);
  invalidate.songs();
  invalidate.artists();

  return ApiResponse.created(res, savedSong, "Song created successfully");
};

/**
 * @route   PUT / PATCH /api/songs/update/:id
 * @desc    Update a song (Admin only)
 * @access  Private/Admin
 */
const update = async (req, res) => {
  const existingSong = await Song.findById(req.params.id).lean();
  if (!existingSong) {
    return ApiResponse.notFound(res, "Song not found");
  }

  const $set = {};
  const $unset = {};
  const {
    name,
    imageURL,
    songURL,
    album,
    artists,
    artist,
    artistId,
    language,
    genres,
    category,
    mood,
    lyrics,
    credits,
    duration,
    isPublic,
  } = req.body;

  if (name !== undefined) $set.name = String(name).trim();
  if (imageURL !== undefined) $set.imageURL = imageURL;
  if (songURL !== undefined) $set.songURL = songURL;
  if (album !== undefined) {
    if (album === null || String(album).trim() === "") {
      $unset.album = "";
    } else {
      const resolvedAlbum = await resolveAlbumField(album);
      if (resolvedAlbum) $set.album = resolvedAlbum;
    }
  }
  if (artists !== undefined || artist !== undefined || artistId !== undefined) {
    const artistResolution = await resolveArtistsPayload({
      artists,
      artist,
      artistId,
    });
    if (artistResolution.error) {
      return ApiResponse.validationError(res, null, artistResolution.error);
    }
    $set.artists = artistResolution.artistIds;
    $set.artist = artistResolution.artistNames;
    $set.artistId = artistResolution.primaryArtistId;
  }
  if (language !== undefined) {
    $set.language = String(language).trim() || "Unknown";
  }
  if (genres !== undefined || category !== undefined) {
    const normalizedGenres = normalizeGenres(genres ?? category);
    if (normalizedGenres.length === 0) {
      return ApiResponse.validationError(
        res,
        null,
        "At least one genre is required",
      );
    }
    $set.genres = normalizedGenres;
    $set.category = normalizedGenres;
  }
  if (mood !== undefined) $set.mood = toStringArray(mood, []);
  if (lyrics !== undefined) $set.lyrics = String(lyrics).trim();
  if (credits !== undefined) $set.credits = toStringArray(credits, []);
  if (duration !== undefined) {
    if (duration === null) {
      $unset.duration = "";
    } else if (Number.isFinite(Number(duration))) {
      $set.duration = Math.round(Number(duration));
    }
  }
  if (isPublic !== undefined) $set.isPublic = isPublic;

  const updatePayload = {};
  if (Object.keys($set).length > 0) updatePayload.$set = $set;
  if (Object.keys($unset).length > 0) updatePayload.$unset = $unset;

  const updatedSong =
    Object.keys(updatePayload).length > 0
      ? await songService.update(req.params.id, updatePayload)
      : await songService.getById(req.params.id);

  if (!updatedSong) {
    return ApiResponse.notFound(res, "Song not found");
  }

  // Safely clean up previous Cloudinary assets only after DB update succeeds
  if (existingSong.imageURL && existingSong.imageURL !== updatedSong.imageURL) {
    cleanupUnusedAsset(existingSong.imageURL, "image").catch(() => {});
  }
  if (existingSong.songURL && existingSong.songURL !== updatedSong.songURL) {
    cleanupUnusedAsset(existingSong.songURL, "video").catch(() => {});
  }

  invalidate.songs();
  invalidate.artists();
  return ApiResponse.success(res, updatedSong, "Song updated successfully");
};

/**
 * @route   DELETE /api/songs/delete/:id
 * @desc    Delete a song and its associated Cloudinary assets (Admin only)
 * @access  Private/Admin
 */
const deleteSong = async (req, res) => {
  // Find the song first to get its asset URLs
  const song = await songService.getById(req.params.id);
  
  if (!song) {
    return ApiResponse.notFound(res, "Song not found");
  }

  // Attempt to delete Cloudinary assets if they exist
  const { deleteCloudinaryAsset, isCloudinaryUrl } = require("../utils/cloudinaryHelper");
  
  if (song.imageURL && isCloudinaryUrl(song.imageURL)) {
    await deleteCloudinaryAsset(song.imageURL, "image").catch(() => {});
  }
  
  if (song.songURL && isCloudinaryUrl(song.songURL)) {
    await deleteCloudinaryAsset(song.songURL, "video").catch(() => {});
  }

  // Delete from database
  await songService.delete(req.params.id);

  invalidate.songs(); // Invalidate cache
  return ApiResponse.success(res, null, "Song deleted successfully");
};

/**
 * @route   PUT /api/songs/play/:id
 * @desc    Increment song play count
 * @access  Public (rate limited)
 */
const incrementPlay = async (req, res) => {
  // Only trust verified user identity attached by optionalAuth (prevent IDOR spoofing)
  const effectiveUserId = req.user?._id;
  const dedupActor = effectiveUserId || req.ip || "anon";
  const dedupKey = `${dedupActor}:${req.params.id}`;

  if (recentPlayDedup.get(dedupKey)) {
    const existing = await songService.getById(req.params.id);
    if (!existing) return ApiResponse.notFound(res, "Song not found");
    return ApiResponse.success(res, existing, "Play already recorded recently");
  }

  const song = await songService.incrementPlayCount(req.params.id);

  if (!song) {
    return ApiResponse.notFound(res, "Song not found");
  }

  recentPlayDedup.set(dedupKey, true);

  // Record PlayHistory event (with artist metadata) for monthly listeners & analytics
  if (effectiveUserId && mongoose.Types.ObjectId.isValid(effectiveUserId)) {
    const PlayHistory = require("../../models/playHistory");
    PlayHistory.addPlay(effectiveUserId, song).catch(() => {});
    invalidate.recommendations(effectiveUserId);
    invalidate.userHistory(effectiveUserId);
  }
  invalidate.artists();

  return ApiResponse.success(res, song, "Play count updated");
};

const hydrateByIds = async (req, res) => {
  const { ids } = req.body;
  const includePrivate = req.user?.role === "admin";
  const songs = await songService.getByIds(ids, { includePrivate });
  return ApiResponse.success(res, songs, "Songs hydrated successfully");
};

module.exports = {
  getOne,
  getAll,
  hydrateByIds,
  getStats,
  getMoods,
  getByMood,
  create,
  update,
  delete: deleteSong,
  incrementPlay,
};
