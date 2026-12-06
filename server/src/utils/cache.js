/**
 * Cache Utility
 *
 * Provides in-memory caching using node-cache.
 * Can be upgraded to Redis for distributed caching.
 */
const NodeCache = require("node-cache");
const logger = require("./logger");

// Default TTL: 5 minutes
const DEFAULT_TTL = 300;

// Create cache instance
const cache = new NodeCache({
  stdTTL: DEFAULT_TTL,
  checkperiod: 60, // Check for expired keys every 60 seconds
  useClones: false, // Don't clone objects (faster)
});

logger.info("📦 Cache initialized (in-memory)");

/**
 * Get value from cache
 * @param {string} key - Cache key
 * @returns {*} Cached value or undefined
 */
function get(key) {
  const value = cache.get(key);
  if (value !== undefined) {
    logger.debug(`Cache HIT: ${key}`);
  }
  return value;
}

/**
 * Set value in cache
 * @param {string} key - Cache key
 * @param {*} value - Value to cache
 * @param {number} ttl - Time to live in seconds (optional)
 */
function set(key, value, ttl = DEFAULT_TTL) {
  cache.set(key, value, ttl);
  logger.debug(`Cache SET: ${key} (TTL: ${ttl}s)`);
}

/**
 * Delete a key from cache
 * @param {string} key - Cache key
 */
function del(key) {
  cache.del(key);
  logger.debug(`Cache DEL: ${key}`);
}

/**
 * Delete all keys matching a pattern
 * @param {string} pattern - Pattern to match (uses startsWith)
 */
function delByPattern(pattern) {
  const keys = cache.keys();
  const matchingKeys = keys.filter((key) => key.startsWith(pattern));
  matchingKeys.forEach((key) => cache.del(key));

  if (matchingKeys.length > 0) {
    logger.debug(`Cache DEL pattern "${pattern}": ${matchingKeys.length} keys`);
  }
}

/**
 * Clear all cache
 */
function flush() {
  cache.flushAll();
  logger.info("Cache FLUSHED");
}

/**
 * Get cache statistics
 */
function getStats() {
  return cache.getStats();
}

/**
 * Express middleware for route-level caching
 * @param {number} ttl - Cache TTL in seconds
 * @param {Function} keyGenerator - Optional function to generate cache key
 */
function cacheMiddleware(ttl = DEFAULT_TTL, keyGenerator = null) {
  return (req, res, next) => {
    // Skip caching for non-GET requests
    if (req.method !== "GET") {
      return next();
    }

    // Generate cache key
    const key = keyGenerator ? keyGenerator(req) : `route:${req.originalUrl}`;

    // Check cache
    const cachedResponse = get(key);
    if (cachedResponse) {
      return res.json(cachedResponse);
    }

    // Store original json method
    const originalJson = res.json.bind(res);

    // Override res.json to cache the response
    res.json = (data) => {
      // Only cache successful responses
      if (res.statusCode >= 200 && res.statusCode < 300) {
        set(key, data, ttl);
      }
      return originalJson(data);
    };

    next();
  };
}

/**
 * Cache invalidation helpers
 */
const invalidate = {
  discover: () => {
    delByPattern("route:/api/discover");
  },
  songs: () => {
    delByPattern("songs:");
    delByPattern("route:/api/songs");
    delByPattern("route:/api/discover");
  },
  albums: () => {
    delByPattern("albums:");
    delByPattern("route:/api/albums");
    delByPattern("route:/api/discover");
  },
  artists: () => {
    delByPattern("artists:");
    delByPattern("route:/api/artists");
    delByPattern("route:/api/discover");
  },
  playlists: () => {
    delByPattern("playlists:");
    delByPattern("route:/api/playlists");
    delByPattern("route:/api/discover");
  },
  recommendations: (userId) => {
    if (userId) {
      del(`recommendations:${userId}`);
    } else {
      delByPattern("recommendations:");
    }
  },
  userHistory: (userId) => {
    if (userId) {
      delByPattern(`route:/api/users/${userId}/history`);
    } else {
      delByPattern("route:/api/users/");
    }
  },
  users: () => {
    delByPattern("route:/api/users/getusers");
  },
  all: () => flush(),
};

module.exports = {
  get,
  set,
  del,
  delByPattern,
  flush,
  getStats,
  cacheMiddleware,
  invalidate,
  // TTL constants
  TTL: {
    SHORT: 60, // 1 minute
    MEDIUM: 300, // 5 minutes
    LONG: 1800, // 30 minutes
    HOUR: 3600, // 1 hour
  },
};
