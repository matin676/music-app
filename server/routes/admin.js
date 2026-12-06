const router = require("express").Router();
const adminController = require("../src/controllers/admin.controller");
const {
  authenticate,
  requireAdmin,
  asyncHandler,
  writeLimiter,
  validateBody,
} = require("../src/middleware");
const {
  createArtistSchema,
  createAlbumSchema,
  createSongSchema,
} = require("../src/schemas");

// All routes here require Admin privileges
router.use(authenticate, requireAdmin);

router.get("/stats", asyncHandler(adminController.getDashboardStats));
router.post(
  "/artist",
  writeLimiter,
  validateBody(createArtistSchema),
  asyncHandler(adminController.createArtist),
);
router.post(
  "/album",
  writeLimiter,
  validateBody(createAlbumSchema),
  asyncHandler(adminController.createAlbum),
);
router.post(
  "/song",
  writeLimiter,
  validateBody(createSongSchema),
  asyncHandler(adminController.createSong),
);

module.exports = router;
