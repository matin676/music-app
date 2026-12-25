/**
 * Request Security Middleware
 *
 * 1. sanitizeRequest          - Strips NoSQL `$` operators, dot-notation keys,
 *                               and prototype-pollution keys from body/query/params.
 * 2. verifyRequestSignature   - Optional HMAC-SHA256 request signing (`X-Timestamp`,
 *                               `X-Nonce`, `X-Signature`) with replay protection.
 * 3. payloadEncryption        - Flag-controlled (`PAYLOAD_ENCRYPTION_ENABLED`) AES-256-GCM
 *                               request body decryption and response encryption.
 */
const crypto = require("crypto");
const NodeCache = require("node-cache");
const { securityConfig, timingSafeEqualHex } = require("../../config/security");
const {
  decryptJsonPayload,
  encryptJsonPayload,
  isEncryptedEnvelope,
  PayloadCryptoError,
} = require("../utils/cryptoPayload");

const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const METHODS_WITH_BODY = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const nonceCache = new NodeCache({
  stdTTL: Math.ceil(securityConfig.requestSigningWindowMs / 1000) + 10,
  checkperiod: 30,
  useClones: false,
});

/**
 * Recursively strips dangerous keys (`$...`, keys with `.`, prototype keys)
 * in-place so nested objects/arrays cannot inject MongoDB query operators.
 */
const sanitizeInPlace = (value, depth = 0) => {
  if (!value || typeof value !== "object" || depth > 12) return value;

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      sanitizeInPlace(value[i], depth + 1);
    }
    return value;
  }

  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".") || BLOCKED_KEYS.has(key)) {
      delete value[key];
    } else {
      sanitizeInPlace(value[key], depth + 1);
    }
  }
  return value;
};

const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    sanitizeInPlace(req.body);
  }
  if (req.params && typeof req.params === "object") {
    sanitizeInPlace(req.params);
  }
  if (req.query && typeof req.query === "object") {
    sanitizeInPlace(req.query);
  }
  next();
};

const isHealthRequest = (req) =>
  req.path === "/health" || req.originalUrl?.startsWith("/api/health");

/**
 * Verifies HMAC-SHA256 signature & prevents replay within `requestSigningWindowMs`.
 *
 * Canonical string signed:
 *   `${METHOD}\n${ORIGINAL_URL}\n${TIMESTAMP}\n${NONCE}\n${BODY_SHA256_OR_MULTIPART}`
 *
 * Security note: A browser client's HMAC key in `VITE_*` can be extracted from
 * the JS bundle by a determined attacker. Server-side Firebase ID token checks,
 * ownership/role verification, Zod schemas, and rate limits remain the primary boundary.
 */
const verifyRequestSignature = (req, res, next) => {
  if (!securityConfig.requestSigningEnabled) return next();
  if (req.method === "OPTIONS" || isHealthRequest(req)) return next();

  const timestampRaw = req.headers["x-timestamp"];
  const nonceRaw = req.headers["x-nonce"];
  const signatureRaw = req.headers["x-signature"];

  if (
    typeof timestampRaw !== "string" ||
    typeof nonceRaw !== "string" ||
    typeof signatureRaw !== "string"
  ) {
    return res.status(401).json({
      success: false,
      code: "MISSING_SIGNATURE",
      message: "Signed request headers are required",
      timestamp: new Date().toISOString(),
    });
  }

  const timestamp = Number(timestampRaw.trim());
  const nonce = nonceRaw.trim();
  const signature = signatureRaw.trim().toLowerCase();

  if (
    !Number.isFinite(timestamp) ||
    Math.abs(Date.now() - timestamp) > securityConfig.requestSigningWindowMs
  ) {
    return res.status(401).json({
      success: false,
      code: "EXPIRED_REQUEST",
      message: "Request timestamp is invalid or expired",
      timestamp: new Date().toISOString(),
    });
  }

  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(nonce)) {
    return res.status(400).json({
      success: false,
      code: "INVALID_NONCE",
      message: "Invalid request nonce format",
      timestamp: new Date().toISOString(),
    });
  }

  if (!/^[0-9a-f]{64}$/.test(signature)) {
    return res.status(401).json({
      success: false,
      code: "INVALID_SIGNATURE",
      message: "Malformed request signature",
      timestamp: new Date().toISOString(),
    });
  }

  const contentType = req.headers["content-type"] || "";
  const isMultipart = contentType.toLowerCase().includes("multipart/form-data");
  const bodyHash = isMultipart
    ? "MULTIPART"
    : crypto
        .createHash("sha256")
        .update(req.rawBody || Buffer.alloc(0))
        .digest("hex");

  const canonical = `${req.method.toUpperCase()}\n${req.originalUrl}\n${timestampRaw.trim()}\n${nonce}\n${bodyHash}`;
  const expected = crypto
    .createHmac("sha256", securityConfig.requestSigningSecret)
    .update(canonical)
    .digest("hex");

  if (!timingSafeEqualHex(signature, expected)) {
    return res.status(401).json({
      success: false,
      code: "INVALID_SIGNATURE",
      message: "Request signature verification failed",
      timestamp: new Date().toISOString(),
    });
  }

  const replayKey = `${timestamp}:${nonce}`;
  if (nonceCache.get(replayKey)) {
    return res.status(403).json({
      success: false,
      code: "REPLAY_DETECTED",
      message: "Duplicate request nonce rejected",
      timestamp: new Date().toISOString(),
    });
  }

  nonceCache.set(replayKey, true);
  return next();
};

/**
 * Flag-controlled AES-256-GCM JSON payload decryption and response encryption.
 * Multipart binary streams bypass request decryption, while JSON responses are
 * still encrypted uniformly whenever `payloadEncryptionEnabled` is true.
 */
const payloadEncryptionMiddleware = (req, res, next) => {
  if (req.method === "OPTIONS" || isHealthRequest(req)) return next();

  const contentType = (req.headers["content-type"] || "").toLowerCase();
  const isMultipart = contentType.includes("multipart/form-data");

  if (!securityConfig.payloadEncryptionEnabled) {
    if (!isMultipart && isEncryptedEnvelope(req.body)) {
      return res.status(400).json({
        success: false,
        code: "ENCRYPTION_DISABLED",
        message: "Server payload encryption is currently disabled",
        timestamp: new Date().toISOString(),
      });
    }
    return next();
  }

  // Decrypt non-empty JSON bodies for mutating methods
  const hasBody = Boolean(req.rawBody && req.rawBody.length > 0);
  if (!isMultipart && METHODS_WITH_BODY.has(req.method) && hasBody) {
    try {
      const decrypted = decryptJsonPayload(req.body, securityConfig);
      req.body = sanitizeInPlace(decrypted);
    } catch (error) {
      const status =
        error instanceof PayloadCryptoError ? error.statusCode : 400;
      return res.status(status).json({
        success: false,
        code: "INVALID_ENCRYPTED_PAYLOAD",
        message: "Invalid or malformed encrypted payload",
        timestamp: new Date().toISOString(),
      });
    }
  }

  // Encrypt outgoing JSON responses (skip error loop if already encrypted)
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (isEncryptedEnvelope(body)) {
      return originalJson(body);
    }
    try {
      const envelope = encryptJsonPayload(body, securityConfig);
      res.setHeader("X-Payload-Encrypted", "1");
      return originalJson(envelope);
    } catch {
      res.statusCode = 500;
      return originalJson({
        success: false,
        code: "ENCRYPTION_ERROR",
        message: "Failed to serialize encrypted response",
        timestamp: new Date().toISOString(),
      });
    }
  };

  return next();
};

module.exports = {
  sanitizeInPlace,
  sanitizeRequest,
  verifyRequestSignature,
  payloadEncryptionMiddleware,
};
