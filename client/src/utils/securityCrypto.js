/**
 * Browser Web Crypto Helpers for AES-256-GCM Payload Encryption & HMAC-SHA256 Signing
 *
 * Interoperates natively with Node.js `crypto` (`aes-256-gcm` & `hmac-sha256`)
 * without shipping external JS crypto bundles.
 */

const IV_BYTES = 12;
const TAG_BYTES = 16;

const bytesToBase64 = (bytes) => {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

const base64ToBytes = (b64) => {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const bytesToHex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/**
 * Parses a 32-byte AES-256 key encoded as 64-char hex or base64.
 */
export const parseAes256KeyBytes = (rawKey) => {
  if (!rawKey || typeof rawKey !== "string" || !rawKey.trim()) {
    throw new Error("Missing payload encryption key");
  }
  const trimmed = rawKey.trim();

  let bytes;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i += 1) {
      bytes[i] = parseInt(trimmed.slice(i * 2, i * 2 + 2), 16);
    }
  } else {
    bytes = base64ToBytes(trimmed);
  }

  if (bytes.length !== 32) {
    throw new Error("Payload encryption key must decode to 32 bytes (256 bits)");
  }
  return bytes;
};

export const isEncryptedEnvelope = (value) =>
  Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      value.encrypted === true &&
      typeof value.iv === "string" &&
      typeof value.tag === "string" &&
      typeof value.ciphertext === "string",
  );

const importAesGcmKey = async (rawKey, usage) => {
  const keyBytes = parseAes256KeyBytes(rawKey);
  return globalThis.crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "AES-GCM" },
    false,
    [usage],
  );
};

/**
 * Encrypts a JSON-serializable payload into `{ encrypted: true, v: 1, kid, iv, tag, ciphertext }`.
 */
export const encryptJsonPayload = async (
  payload,
  { payloadEncryptionKey, payloadEncryptionKeyId = "v1" },
) => {
  const key = await importAesGcmKey(payloadEncryptionKey, "encrypt");
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const encoded = new TextEncoder().encode(
    JSON.stringify(payload === undefined ? null : payload),
  );

  const sealed = new Uint8Array(
    await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv, tagLength: TAG_BYTES * 8 },
      key,
      encoded,
    ),
  );

  const splitAt = sealed.length - TAG_BYTES;
  const ciphertext = sealed.subarray(0, splitAt);
  const tag = sealed.subarray(splitAt);

  return {
    encrypted: true,
    v: 1,
    kid: payloadEncryptionKeyId,
    iv: bytesToBase64(iv),
    tag: bytesToBase64(tag),
    ciphertext: bytesToBase64(ciphertext),
  };
};

/**
 * Decrypts an AES-256-GCM envelope produced by server/client.
 */
export const decryptJsonPayload = async (envelope, { payloadEncryptionKey }) => {
  if (!isEncryptedEnvelope(envelope)) {
    throw new Error("Invalid encrypted payload envelope");
  }

  const key = await importAesGcmKey(payloadEncryptionKey, "decrypt");
  const iv = base64ToBytes(envelope.iv);
  const tag = base64ToBytes(envelope.tag);
  const ciphertext = base64ToBytes(envelope.ciphertext);

  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error("Invalid encrypted payload parameters");
  }

  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext, 0);
  combined.set(tag, ciphertext.length);

  const plainBuffer = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv, tagLength: TAG_BYTES * 8 },
    key,
    combined,
  );

  const plainText = new TextDecoder().decode(plainBuffer);
  return JSON.parse(plainText);
};

export const sha256Hex = async (text = "") => {
  const encoded = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
};

export const generateNonce = () => {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return bytesToHex(bytes);
};

/**
 * Computes HMAC-SHA256 request signing headers (`X-Timestamp`, `X-Nonce`, `X-Signature`).
 */
export const signRequestHeaders = async ({
  method,
  pathWithQuery,
  bodyText = "",
  isMultipart = false,
  signingSecret,
}) => {
  if (!signingSecret) {
    throw new Error("Missing VITE_REQUEST_SIGNING_SECRET");
  }

  const timestamp = String(Date.now());
  const nonce = generateNonce();
  const bodyHash = isMultipart ? "MULTIPART" : await sha256Hex(bodyText);
  const canonical = `${method.toUpperCase()}\n${pathWithQuery}\n${timestamp}\n${nonce}\n${bodyHash}`;

  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(signingSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const sigBuf = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(canonical),
  );

  return {
    "X-Timestamp": timestamp,
    "X-Nonce": nonce,
    "X-Signature": bytesToHex(new Uint8Array(sigBuf)),
  };
};
