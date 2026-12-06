/**
 * Artist Routes
 *
 * Thin routing layer for artist operations.
 */
const router = require("express").Router();

const {
  authenticate,
  requireAdmin,
  asyncHandler,
  writeLimiter,
  validateBody,
  validateParams,
} = require("../src/middleware");
const {
  idParamSchema,
  createArtistSchema,
  updateArtistSchema,
} = require("../src/schemas");
const { cacheMiddleware, TTL } = require("../src/utils/cache");

const artistController = require("../src/controllers/artist.controller");

/**
 * @route   POST /api/artists/save
 * @desc    Create a new artist (Admin only)
 * @access  Private/Admin
 */
router.post(
  "/save",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateBody(createArtistSchema),
  asyncHandler(artistController.create),
);

/**
 * @route   GET /api/artists/getone/:id
 * @desc    Get a single artist by ID
 * @access  Public
 */
router.get(
  "/getone/:id",
  validateParams(idParamSchema),
  cacheMiddleware(TTL.MEDIUM),
  asyncHandler(artistController.getOne),
);

/**
 * @route   GET /api/artists/getall
 * @desc    Get all artists
 * @access  Public
 */
router.get(
  "/getall",
  cacheMiddleware(TTL.MEDIUM),
  asyncHandler(artistController.getAll),
);

/**
 * @route   PUT /api/artists/update/:id
 * @desc    Update an artist (Admin only) - Also updates artist name in all songs
 * @access  Private/Admin
 */
const updateArtistMiddlewares = [
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(idParamSchema),
  validateBody(updateArtistSchema),
  asyncHandler(artistController.update),
];

router.put("/update/:id", ...updateArtistMiddlewares);
router.patch("/update/:id", ...updateArtistMiddlewares);

/**
 * @route   DELETE /api/artists/delete/:id
 * @desc    Delete an artist (Admin only)
 * @access  Private/Admin
 */
router.delete(
  "/delete/:id",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(idParamSchema),
  asyncHandler(artistController.delete),
);

module.exports = router;
