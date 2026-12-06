/**
 * Rate Limiter Middleware
 *
 * Provides different rate limiting strategies for various routes:
 * - General: 500 requests per 15 minutes (development-friendly)
 * - Auth: 100 requests per 15 minutes
 * - Play: 120 requests per minute (prevent play count abuse)
 */
const rateLimit = require("express-rate-limit");

/**
 * General rate limiter for all API routes
 * 500 requests per 15 minutes per IP
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "development" ? 5000 : 500,
  message: {
    success: false,
    message: "Too many requests, please try again later",
    retryAfter: "15 minutes",
  },
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false, // Disable X-RateLimit-* headers
});

/**
 * Rate limiter for authentication routes
 * 100 requests per 15 minutes per IP
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "development" ? 2000 : 100,
  message: {
    success: false,
    message: "Too many login attempts, please try again later",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for play count endpoint
 * 120 requests per minute per IP (prevents artificial inflation)
 */
const playLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120,
  message: {
    success: false,
    message: "Too many play requests, please slow down",
    retryAfter: "1 minute",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "development" ? 1000 : 120,
  message: {
    success: false,
    message: "Too many write requests, please slow down",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "development" ? 500 : 30,
  message: {
    success: false,
    message: "Too many file upload requests, please try again later",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  generalLimiter,
  authLimiter,
  playLimiter,
  writeLimiter,
  uploadLimiter,
};
