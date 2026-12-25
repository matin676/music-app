/**
 * Server Security Configuration
 *
 * Centralizes all security flags, keys, CORS allowlist, and anti-replay settings.
 *
 * PAYLOAD ENCRYPTION FLAG (`PAYLOAD_ENCRYPTION_ENABLED` / `ENCRYPT_PAYLOAD`):
 * - When `false`: API requests and responses use standard plain JSON.
 * - When `true` : JSON payloads are encrypted end-to-end between client and server
 *   using AES-256-GCM (`{ encrypted: true, v: 1, kid, iv, tag, ciphertext }`).
 * - Defaults to `true` in production (`NODE_ENV=production`) and `false` in dev,
 *   while remaining explicitly toggleable via env vars.
 *
 * REQUEST SIGNING FLAG (`REQUEST_SIGNING_ENABLED`):
 * - Adds HMAC-SHA256 signing (`X-Timestamp`, `X-Nonce`, `X-Signature`) with short
 *   timestamp window + nonce replay protection against casual external callers.
 * - Note: Browser-embedded signing/encryption secrets can still be inspected in
 *   DevTools by a determined attacker. Server-side Firebase ID token verification,
 *   RBAC/ownership checks, schema validation, and rate limiting remain the true
 *   security boundary.
 */
const crypto = require("crypto");

const parseBoolean = (value, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return fallback;
};

/**
 * Decode a 32-byte AES-256 key from either 64-char hex or base64 encoding.
 * Returns null when empty; throws on malformed non-empty key material.
 */
const parseAes256Key = (rawKey, label = "PAYLOAD_ENCRYPTION_KEY") => {
  if (!rawKey || typeof rawKey !== "string" || !rawKey.trim()) return null;
  const trimmed = rawKey.trim();

  let buf;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    buf = Buffer.from(trimmed, "hex");
  } else {
    buf = Buffer.from(trimmed, "base64");
  }

  if (buf.length !== 32) {
    throw new Error(
      `${label} must decode to exactly 32 bytes (256 bits) via 64 hex characters or 44-char base64`,
    );
  }
  return buf;
};

const loadEncryptionKeys = () => {
  const keys = new Map();
  const activeKeyId = (process.env.PAYLOAD_ENCRYPTION_KEY_ID || "v1").trim() || "v1";

  if (process.env.PAYLOAD_ENCRYPTION_KEYS) {
    let parsed;
    try {
      parsed = JSON.parse(process.env.PAYLOAD_ENCRYPTION_KEYS);
    } catch {
      throw new Error("PAYLOAD_ENCRYPTION_KEYS must be valid JSON");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("PAYLOAD_ENCRYPTION_KEYS must be an object mapping kid -> key");
    }
    for (const [kid, val] of Object.entries(parsed)) {
      const buf = parseAes256Key(val, `PAYLOAD_ENCRYPTION_KEYS.${kid}`);
      if (buf) keys.set(kid, buf);
    }
  }

  const primary = parseAes256Key(process.env.PAYLOAD_ENCRYPTION_KEY);
  if (primary) {
    keys.set(activeKeyId, primary);
  }

  return { activeKeyId, keys };
};

const isProd = process.env.NODE_ENV === "production";

const rawEncryptionFlag =
  process.env.PAYLOAD_ENCRYPTION_ENABLED ?? process.env.ENCRYPT_PAYLOAD;
const payloadEncryptionEnabled = parseBoolean(rawEncryptionFlag, isProd);

const requestSigningEnabled = parseBoolean(
  process.env.REQUEST_SIGNING_ENABLED,
  isProd && Boolean(process.env.REQUEST_SIGNING_SECRET),
);

const parsedWindowSec = Number(process.env.REQUEST_SIGNING_WINDOW_SEC);
const requestSigningWindowMs =
  Number.isFinite(parsedWindowSec) && parsedWindowSec >= 5 && parsedWindowSec <= 300
    ? parsedWindowSec * 1000
    : 60 * 1000;

const normalizeOrigin = (rawOrigin) => {
  if (!rawOrigin || typeof rawOrigin !== "string") return "";
  const cleaned = rawOrigin.trim().replace(/^['"]|['"]$/g, "").replace(/\/+$/, "");
  if (!cleaned || cleaned === "*") return "";
  // Keep wildcard pattern intact except lowercasing scheme/host part cleanly
  if (cleaned.includes("*")) {
    return cleaned.toLowerCase();
  }
  try {
    const parsed = new URL(cleaned);
    return `${parsed.protocol}//${parsed.host}`.toLowerCase();
  } catch {
    return cleaned.toLowerCase();
  }
};

const devFallbackOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://localhost:4173",
  "http://localhost:3000",
];
const rawOriginSources = [
  process.env.ALLOWED_ORIGINS,
  process.env.CORS_ORIGINS,
  process.env.CLIENT_URL,
]
  .filter(Boolean)
  .join(",");

const envOrigins = rawOriginSources
  .split(/[\s,;]+/)
  .map(normalizeOrigin)
  .filter(Boolean);

const configuredOrigins = Array.from(
  new Set(isProd ? envOrigins : [...devFallbackOrigins, ...envOrigins]),
);

const exactOrigins = new Set(configuredOrigins.filter((o) => !o.includes("*")));
const wildcardOriginRegexes = configuredOrigins
  .filter((o) => o.includes("*"))
  .map((pattern) => {
    const escaped = pattern
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, "[a-zA-Z0-9-]+");
    return new RegExp(`^${escaped}$`, "i");
  });

const allowedOrigins = {
  size: exactOrigins.size + wildcardOriginRegexes.length,
  has: (origin) => {
    const normalized = normalizeOrigin(origin);
    if (!normalized) return false;
    if (exactOrigins.has(normalized)) return true;
    return wildcardOriginRegexes.some((rx) => rx.test(normalized));
  },
};

const { activeKeyId, keys: encryptionKeys } = loadEncryptionKeys();

const securityConfig = {
  isProd,
  payloadEncryptionEnabled,
  activeKeyId,
  encryptionKeys,
  requestSigningEnabled,
  requestSigningSecret: (process.env.REQUEST_SIGNING_SECRET || "").trim(),
  requestSigningWindowMs,
  requireEmailVerified: parseBoolean(process.env.REQUIRE_EMAIL_VERIFIED, false),
  allowedOrigins,
  bodyLimit: process.env.REQUEST_BODY_LIMIT || "512kb",
};

/**
 * Validate critical security config before starting HTTP server.
 * Fails closed if payload encryption or request signing is enabled without keys.
 */
const validateSecurityConfig = () => {
  if (securityConfig.payloadEncryptionEnabled) {
    const activeKey = securityConfig.encryptionKeys.get(
      securityConfig.activeKeyId,
    );
    if (!activeKey) {
      throw new Error(
        `Payload encryption is enabled (kid="${securityConfig.activeKeyId}"), but no valid 32-byte PAYLOAD_ENCRYPTION_KEY is configured. Set PAYLOAD_ENCRYPTION_KEY or explicitly set PAYLOAD_ENCRYPTION_ENABLED=false.`,
      );
    }
  }

  if (securityConfig.requestSigningEnabled) {
    if (securityConfig.requestSigningSecret.length < 32) {
      throw new Error(
        "REQUEST_SIGNING_ENABLED is true, but REQUEST_SIGNING_SECRET is missing or shorter than 32 characters.",
      );
    }
  }

  if (securityConfig.isProd && securityConfig.allowedOrigins.size === 0) {
    console.warn(
      "[Security Warning] NODE_ENV=production and ALLOWED_ORIGINS/CORS_ORIGINS/CLIENT_URL are empty; all browser CORS requests will be blocked.",
    );
  }
};

/**
 * Constant-time buffer equality helper for signatures.
 */
const timingSafeEqualHex = (aHex, bHex) => {
  if (typeof aHex !== "string" || typeof bHex !== "string") return false;
  const aBuf = Buffer.from(aHex, "utf8");
  const bBuf = Buffer.from(bHex, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
};

module.exports = {
  securityConfig,
  validateSecurityConfig,
  parseBoolean,
  parseAes256Key,
  timingSafeEqualHex,
};
