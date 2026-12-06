/**
 * AES-256-GCM Payload Encryption Utilities
 *
 * Envelope format:
 * {
 *   encrypted: true,
 *   v: 1,
 *   kid: "v1",
 *   iv: "<base64 12-byte nonce>",
 *   tag: "<base64 16-byte GCM auth tag>",
 *   ciphertext: "<base64 ciphertext>"
 * }
 */
const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

class PayloadCryptoError extends Error {
  constructor(message = "Invalid or malformed encrypted payload") {
    super(message);
    this.name = "PayloadCryptoError";
    this.statusCode = 400;
    this.code = "INVALID_ENCRYPTED_PAYLOAD";
  }
}

const isEncryptedEnvelope = (value) =>
  Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      value.encrypted === true &&
      typeof value.iv === "string" &&
      typeof value.tag === "string" &&
      typeof value.ciphertext === "string",
  );

/**
 * Encrypts a JSON-serializable value into an AES-256-GCM envelope.
 */
const encryptJsonPayload = (payload, securityConfig) => {
  const { activeKeyId, encryptionKeys } = securityConfig;
  const key = encryptionKeys?.get(activeKeyId);
  if (!key) {
    throw new Error("Missing active payload encryption key");
  }

  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: TAG_BYTES,
  });

  const plaintext = JSON.stringify(payload === undefined ? null : payload);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return {
    encrypted: true,
    v: 1,
    kid: activeKeyId,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
};

/**
 * Decrypts and JSON-parses an AES-256-GCM envelope.
 * Throws PayloadCryptoError on tampered, invalid, or unknown-key payloads.
 */
const decryptJsonPayload = (envelope, securityConfig) => {
  if (!isEncryptedEnvelope(envelope)) {
    throw new PayloadCryptoError("Encrypted payload envelope expected");
  }

  if (envelope.v !== undefined && envelope.v !== 1) {
    throw new PayloadCryptoError("Unsupported encryption version");
  }

  const kid =
    typeof envelope.kid === "string" && envelope.kid.trim()
      ? envelope.kid.trim()
      : securityConfig.activeKeyId;

  const key = securityConfig.encryptionKeys?.get(kid);
  if (!key) {
    throw new PayloadCryptoError("Unknown payload key identifier");
  }

  let iv;
  let tag;
  let ciphertext;
  try {
    iv = Buffer.from(envelope.iv, "base64");
    tag = Buffer.from(envelope.tag, "base64");
    ciphertext = Buffer.from(envelope.ciphertext, "base64");
  } catch {
    throw new PayloadCryptoError("Malformed encrypted encoding");
  }

  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES || ciphertext.length === 0) {
    throw new PayloadCryptoError("Malformed encrypted parameters");
  }

  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: TAG_BYTES,
    });
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return JSON.parse(decrypted.toString("utf8"));
  } catch {
    throw new PayloadCryptoError("Invalid or tampered encrypted payload");
  }
};

module.exports = {
  PayloadCryptoError,
  isEncryptedEnvelope,
  encryptJsonPayload,
  decryptJsonPayload,
};
