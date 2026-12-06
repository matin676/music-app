/**
 * Standalone Server Security Verification Suite
 * Tests AES-256-GCM payload crypto, NoSQL sanitization, HMAC signing + replay cache,
 * and SSRF/URL validators without requiring a live MongoDB connection.
 */
const assert = require("assert");
const crypto = require("crypto");

const TEST_KEY_V1 =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const TEST_KEY_V2 =
  "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";
const TEST_HMAC_SECRET = "super-strong-signing-secret-for-verification-123456";

process.env.NODE_ENV = "test";
process.env.PAYLOAD_ENCRYPTION_ENABLED = "true";
process.env.PAYLOAD_ENCRYPTION_KEY_ID = "v2";
process.env.PAYLOAD_ENCRYPTION_KEYS = JSON.stringify({
  v1: TEST_KEY_V1,
  v2: TEST_KEY_V2,
});
process.env.REQUEST_SIGNING_ENABLED = "true";
process.env.REQUEST_SIGNING_SECRET = TEST_HMAC_SECRET;
process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";

const { securityConfig, validateSecurityConfig } = require("../config/security");
const {
  encryptJsonPayload,
  decryptJsonPayload,
  PayloadCryptoError,
} = require("../src/utils/cryptoPayload");
const {
  sanitizeInPlace,
  verifyRequestSignature,
  payloadEncryptionMiddleware,
} = require("../src/middleware/security");
const {
  isCloudinaryUrl,
  isSafeMediaUrl,
} = require("../src/utils/cloudinaryHelper");

function run() {
  validateSecurityConfig();
  assert.strictEqual(securityConfig.payloadEncryptionEnabled, true);
  assert.strictEqual(securityConfig.requestSigningEnabled, true);

  // 1. AES-256-GCM encryption & key rotation roundtrip
  const sample = { user: "alice", songs: ["a", "b"], isPublic: false };
  const envelopeV2 = encryptJsonPayload(sample, securityConfig);
  assert.strictEqual(envelopeV2.encrypted, true);
  assert.strictEqual(envelopeV2.kid, "v2");
  assert.deepStrictEqual(decryptJsonPayload(envelopeV2, securityConfig), sample);

  // Older key v1 still decryptable for seamless key rotation
  const envelopeV1 = encryptJsonPayload(sample, {
    ...securityConfig,
    activeKeyId: "v1",
  });
  assert.strictEqual(envelopeV1.kid, "v1");
  assert.deepStrictEqual(decryptJsonPayload(envelopeV1, securityConfig), sample);

  // Tampered tag rejected cleanly
  assert.throws(
    () =>
      decryptJsonPayload(
        {
          ...envelopeV2,
          tag: Buffer.alloc(16, 7).toString("base64"),
        },
        securityConfig,
      ),
    PayloadCryptoError,
  );

  // 2. NoSQL / prototype pollution sanitization
  const dirty = {
    name: "Valid",
    $where: "1==1",
    "nested.dot": "bad",
    nested: { $ne: null, ok: true },
  };
  sanitizeInPlace(dirty);
  assert.strictEqual(dirty.name, "Valid");
  assert.strictEqual("$where" in dirty, false);
  assert.strictEqual("nested.dot" in dirty, false);
  assert.strictEqual("$ne" in dirty.nested, false);
  assert.strictEqual(dirty.nested.ok, true);

  // 3. HMAC request signing & anti-replay verification
  const createRes = () => {
    const headers = {};
    return {
      statusCode: 200,
      headers,
      body: null,
      setHeader(k, v) {
        headers[k] = v;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        return this;
      },
    };
  };

  const ts = String(Date.now());
  const nonce = crypto.randomBytes(16).toString("hex");
  const rawBody = Buffer.from(JSON.stringify(envelopeV2), "utf8");
  const bodyHash = crypto.createHash("sha256").update(rawBody).digest("hex");
  const canonical = `POST\n/api/playlists/savePlaylist\n${ts}\n${nonce}\n${bodyHash}`;
  const sig = crypto
    .createHmac("sha256", TEST_HMAC_SECRET)
    .update(canonical)
    .digest("hex");

  const validReq = {
    method: "POST",
    path: "/playlists/savePlaylist",
    originalUrl: "/api/playlists/savePlaylist",
    headers: {
      "content-type": "application/json",
      "x-timestamp": ts,
      "x-nonce": nonce,
      "x-signature": sig,
    },
    rawBody,
  };
  let nextCalled = false;
  verifyRequestSignature(validReq, createRes(), () => {
    nextCalled = true;
  });
  assert.strictEqual(nextCalled, true);

  // Replay of same (timestamp, nonce) must be rejected with 403
  const replayRes = createRes();
  let replayNext = false;
  verifyRequestSignature(validReq, replayRes, () => {
    replayNext = true;
  });
  assert.strictEqual(replayNext, false);
  assert.strictEqual(replayRes.statusCode, 403);
  assert.strictEqual(replayRes.body.code, "REPLAY_DETECTED");

  // Tampered signature must be rejected with 401
  const badSigRes = createRes();
  verifyRequestSignature(
    {
      ...validReq,
      headers: {
        ...validReq.headers,
        "x-nonce": crypto.randomBytes(16).toString("hex"),
        "x-signature": "0".repeat(64),
      },
    },
    badSigRes,
    () => {},
  );
  assert.strictEqual(badSigRes.statusCode, 401);

  // 4. Payload encryption middleware decrypt + response encrypt
  const mwReq = {
    method: "POST",
    path: "/playlists/savePlaylist",
    originalUrl: "/api/playlists/savePlaylist",
    headers: { "content-type": "application/json" },
    rawBody,
    body: { ...envelopeV2 },
  };
  const mwRes = createRes();
  let mwNext = false;
  payloadEncryptionMiddleware(mwReq, mwRes, () => {
    mwNext = true;
  });
  assert.strictEqual(mwNext, true);
  assert.deepStrictEqual(mwReq.body, sample);
  mwRes.json({ success: true, data: "ok" });
  assert.strictEqual(mwRes.headers["X-Payload-Encrypted"], "1");
  assert.strictEqual(mwRes.body.encrypted, true);
  assert.deepStrictEqual(decryptJsonPayload(mwRes.body, securityConfig), {
    success: true,
    data: "ok",
  });

  // 5. SSRF / Cloudinary URL validation
  assert.strictEqual(
    isCloudinaryUrl(
      "https://res.cloudinary.com/demo-cloud/image/upload/v1/musicapp/images/test.png",
    ),
    true,
  );
  assert.strictEqual(
    isCloudinaryUrl("https://evil.com/?res.cloudinary.com/demo-cloud/upload/a"),
    false,
  );
  assert.strictEqual(
    isCloudinaryUrl(
      "https://res.cloudinary.com/other-cloud/image/upload/v1/x.png",
    ),
    false,
  );
  assert.strictEqual(isSafeMediaUrl("javascript:alert(1)"), false);
  assert.strictEqual(isSafeMediaUrl("https://cdn.example.com/art.jpg"), true);

  console.log("All server security checks passed!");
}

run();
