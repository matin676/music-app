/**
 * Middleware Index
 * Central export for all middleware functions
 */

const { authenticate, optionalAuth, requireRegisteredUser, extractBearerToken } = require("./auth");
const { requireAdmin, attachDbUser } = require("./admin");
const { errorHandler, asyncHandler, ApiError } = require("./errorHandler");
const {
  generalLimiter,
  authLimiter,
  playLimiter,
  writeLimiter,
  uploadLimiter,
} = require("./rateLimiter");
const { validateBody, validateQuery, validateParams } = require("./validate");
const {
  sanitizeRequest,
  verifyRequestSignature,
  payloadEncryptionMiddleware,
} = require("./security");

module.exports = {
  // Authentication
  authenticate,
  optionalAuth,
  requireRegisteredUser,
  extractBearerToken,

  // Authorization
  requireAdmin,
  attachDbUser,

  // Security & Crypto
  sanitizeRequest,
  verifyRequestSignature,
  payloadEncryptionMiddleware,

  // Error Handling
  errorHandler,
  asyncHandler,
  ApiError,

  // Rate Limiting
  generalLimiter,
  authLimiter,
  playLimiter,
  writeLimiter,
  uploadLimiter,

  // Validation
  validateBody,
  validateQuery,
  validateParams,
};
