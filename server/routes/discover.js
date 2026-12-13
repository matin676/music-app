/**
 * Discover Routes
 *
 * Aggregated single-request home/discover feed for rapid client hydration.
 */
const router = require("express").Router();
const { asyncHandler, optionalAuth } = require("../src/middleware");
const { cacheMiddleware, TTL } = require("../src/utils/cache");
const discoverController = require("../src/controllers/discover.controller");

router.get(
  "/",
  cacheMiddleware(TTL.SHORT),
  asyncHandler(discoverController.getFeed),
);

router.get(
  "/bootstrap",
  optionalAuth,
  asyncHandler(discoverController.getBootstrap),
);

module.exports = router;
