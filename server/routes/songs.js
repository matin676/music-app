/**
 * Songs Routes (Refactored)
 *
 * Thin routing layer that delegates to controllers.
 *
 * PUBLIC: GET /getall, GET /getone/:id, GET /stats, GET /moods, GET /mood/:mood
 * ADMIN ONLY: POST /save, PUT /update/:id, DELETE /delete/:id
 */
const router = require("express").Router();

// Middleware (from centralized index)
const {
  asyncHandler,
  authenticate,
  optionalAuth,
  requireAdmin,
  playLimiter,
  writeLimiter,
  validateBody,
  validateParams,
} = require("../src/middleware");
const {
  idParamSchema,
  createSongSchema,
  updateSongSchema,
  hydrateSongsSchema,
} = require("../src/schemas");
const { cacheMiddleware, TTL } = require("../src/utils/cache");

// Controller
const songController = require("../src/controllers/song.controller");

/**
 * @route   GET /api/songs/getone/:id
 * @desc    Get a single song by ID
 * @access  Public
 */
router.get(
  "/getone/:id",
  optionalAuth,
  validateParams(idParamSchema),
  asyncHandler(songController.getOne),
);

/**
 * @route   GET /api/songs/getall
 * @desc    Get all songs with search, filter, sort, and pagination
 * @access  Public
 */
router.get(
  "/getall",
  optionalAuth,
  cacheMiddleware(
    TTL.SHORT,
    (req) =>
      `route:${req.originalUrl}:role=${req.user?.role === "admin" ? "admin" : "public"}`,
  ),
  asyncHandler(songController.getAll),
);

/**
 * @route   POST /api/songs/hydrate
 * @desc    Hydrate an ordered batch of song IDs (queue/offline resume for mobile)
 * @access  Public (private songs require Admin)
 */
router.post(
  "/hydrate",
  optionalAuth,
  validateBody(hydrateSongsSchema),
  asyncHandler(songController.hydrateByIds),
);

/**
 * @route   GET /api/songs/stats
 * @desc    Get aggregated stats
 * @access  Public
 */
router.get(
  "/stats",
  cacheMiddleware(TTL.MEDIUM),
  asyncHandler(songController.getStats),
);

/**
 * @route   GET /api/songs/moods
 * @desc    Get all available moods with counts
 * @access  Public
 */
router.get(
  "/moods",
  cacheMiddleware(TTL.LONG),
  asyncHandler(songController.getMoods),
);

/**
 * @route   GET /api/songs/mood/:mood
 * @desc    Get songs by specific mood
 * @access  Public
 */
router.get("/mood/:mood", asyncHandler(songController.getByMood));

/**
 * @route   PUT /api/songs/play/:id
 * @desc    Increment song play count
 * @access  Public (rate limited)
 */
router.put(
  "/play/:id",
  optionalAuth,
  playLimiter,
  validateParams(idParamSchema),
  asyncHandler(songController.incrementPlay),
);

/**
 * @route   POST /api/songs/save
 * @desc    Create a new song (Admin only)
 * @access  Private/Admin
 */
router.post(
  "/save",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateBody(createSongSchema),
  asyncHandler(songController.create),
);

/**
 * @route   PUT /api/songs/update/:id
 * @desc    Update a song (Admin only)
 * @access  Private/Admin
 */
const updateSongMiddlewares = [
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(idParamSchema),
  validateBody(updateSongSchema),
  asyncHandler(songController.update),
];

router.put("/update/:id", ...updateSongMiddlewares);
router.patch("/update/:id", ...updateSongMiddlewares);

/**
 * @route   DELETE /api/songs/delete/:id
 * @desc    Delete a song (Admin only)
 * @access  Private/Admin
 */
router.delete(
  "/delete/:id",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(idParamSchema),
  asyncHandler(songController.delete),
);

module.exports = router;
