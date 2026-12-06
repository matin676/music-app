/**
 * Client Security Configuration
 *
 * PAYLOAD ENCRYPTION FLAG (`VITE_PAYLOAD_ENCRYPTION_ENABLED` / `VITE_ENCRYPT_PAYLOAD`):
 * - Must match the server's `PAYLOAD_ENCRYPTION_ENABLED` / `ENCRYPT_PAYLOAD` flag.
 * - When `false`: Requests and responses use standard plain JSON.
 * - When `true` : JSON requests/responses are encrypted using AES-256-GCM
 *   ({ encrypted: true, v: 1, kid, iv, tag, ciphertext }).
 * - Defaults to `true` in production builds (`import.meta.env.PROD`) and `false` in dev,
 *   while remaining explicitly toggleable via `VITE_PAYLOAD_ENCRYPTION_ENABLED=false|true`.
 *
 * REQUEST SIGNING FLAG (`VITE_REQUEST_SIGNING_ENABLED`):
 * - Adds HMAC-SHA256 headers (`X-Timestamp`, `X-Nonce`, `X-Signature`) on API calls
 *   to raise the bar against casual unauthenticated / raw script abuse.
 * - SECURITY HONESTY NOTE: Any key shipped inside a browser SPA bundle (`VITE_*`)
 *   can still be inspected or extracted via browser DevTools by a determined attacker.
 *   Server-side Firebase ID token verification, authorization, schema validation, and
 *   rate limiting remain the real security boundary.
 */

export const parseBoolean = (value, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return fallback;
};

const isProd = Boolean(import.meta.env?.PROD);

const rawEncryptionFlag =
  import.meta.env?.VITE_PAYLOAD_ENCRYPTION_ENABLED ??
  import.meta.env?.VITE_ENCRYPT_PAYLOAD;

const payloadEncryptionKey = (
  import.meta.env?.VITE_PAYLOAD_ENCRYPTION_KEY || ""
).trim();

const payloadEncryptionKeyId =
  (import.meta.env?.VITE_PAYLOAD_ENCRYPTION_KEY_ID || "v1").trim() || "v1";

const requestSigningSecret = (
  import.meta.env?.VITE_REQUEST_SIGNING_SECRET || ""
).trim();

const securityConfig = {
  isProd,
  payloadEncryptionEnabled: parseBoolean(rawEncryptionFlag, isProd),
  payloadEncryptionKey,
  payloadEncryptionKeyId,
  requestSigningEnabled: parseBoolean(
    import.meta.env?.VITE_REQUEST_SIGNING_ENABLED,
    isProd && Boolean(requestSigningSecret),
  ),
  requestSigningSecret,
};

export const getSecurityConfig = () => securityConfig;

export default securityConfig;
