/**
 * Discover Routes
 *
 * Aggregated single-request home/discover feed for rapid client hydration.
 */
const router = require("express").Router();
const { asyncHandler } = require("../src/middleware");
const { cacheMiddleware, TTL } = require("../src/utils/cache");
const discoverController = require("../src/controllers/discover.controller");

router.get(
  "/",
  cacheMiddleware(TTL.SHORT),
  asyncHandler(discoverController.getFeed),
);

module.exports = router;
