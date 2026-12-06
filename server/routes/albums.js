/**
 * Album Routes
 *
 * Thin routing layer for album operations.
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
  createAlbumSchema,
  updateAlbumSchema,
} = require("../src/schemas");
const { cacheMiddleware, TTL } = require("../src/utils/cache");

const albumController = require("../src/controllers/album.controller");

/**
 * @route   POST /api/albums/save
 * @desc    Create a new album (Admin only)
 * @access  Private/Admin
 */
router.post(
  "/save",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateBody(createAlbumSchema),
  asyncHandler(albumController.create),
);

/**
 * @route   GET /api/albums/getone/:id
 * @desc    Get a single album by ID
 * @access  Public
 */
router.get(
  "/getone/:id",
  validateParams(idParamSchema),
  cacheMiddleware(TTL.MEDIUM),
  asyncHandler(albumController.getOne),
);

/**
 * @route   GET /api/albums/getall
 * @desc    Get all albums
 * @access  Public
 */
router.get(
  "/getall",
  cacheMiddleware(TTL.MEDIUM),
  asyncHandler(albumController.getAll),
);

/**
 * @route   PUT /api/albums/update/:id
 * @desc    Update an album (Admin only) - Also updates album name in all songs
 * @access  Private/Admin
 */
const updateAlbumMiddlewares = [
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(idParamSchema),
  validateBody(updateAlbumSchema),
  asyncHandler(albumController.update),
];

router.put("/update/:id", ...updateAlbumMiddlewares);
router.patch("/update/:id", ...updateAlbumMiddlewares);

/**
 * @route   DELETE /api/albums/delete/:id
 * @desc    Delete an album (Admin only)
 * @access  Private/Admin
 */
router.delete(
  "/delete/:id",
  authenticate,
  requireAdmin,
  writeLimiter,
  validateParams(idParamSchema),
  asyncHandler(albumController.delete),
);

module.exports = router;
