/**
 * API Client Configuration
 *
 * Centralized Axios instance with:
 * - Base URL configuration
 * - Request interceptor for Firebase ID tokens, optional AES-256-GCM payload
 *   encryption, and optional HMAC-SHA256 anti-replay signing headers
 * - Response interceptor for payload decryption and normalized errors
 */
import axios from "axios";
import { getAuth } from "firebase/auth";
import securityConfig from "../../config/security";
import {
  decryptJsonPayload,
  encryptJsonPayload,
  isEncryptedEnvelope,
  signRequestHeaders,
} from "../../utils/securityCrypto";

const rawApiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ""
)
  .trim()
  .replace(/^['"]|['"]$/g, "")
  .replace(/\/+$/, "");

if (import.meta.env.PROD && !rawApiBaseUrl) {
  console.error(
    "[Config Error] VITE_API_BASE_URL (or VITE_API_URL) is not configured for production build.",
  );
}
if (
  import.meta.env.PROD &&
  securityConfig.payloadEncryptionEnabled &&
  !securityConfig.payloadEncryptionKey
) {
  console.error(
    "[Config Error] VITE_PAYLOAD_ENCRYPTION_ENABLED is true, but VITE_PAYLOAD_ENCRYPTION_KEY is missing.",
  );
}
if (
  import.meta.env.PROD &&
  securityConfig.requestSigningEnabled &&
  securityConfig.requestSigningSecret.length < 32
) {
  console.error(
    "[Config Error] VITE_REQUEST_SIGNING_ENABLED is true, but VITE_REQUEST_SIGNING_SECRET is missing or shorter than 32 characters.",
  );
}

const normalizeApiBaseUrl = (url) => {
  if (!url) return "http://localhost:4000";
  // Prevent accidental http:// mixed-content / redirect CORS failure on https:// production pages
  if (
    typeof window !== "undefined" &&
    window.location?.protocol === "https:" &&
    /^http:\/\/(?!localhost\b|127\.0\.0\.1\b)/i.test(url)
  ) {
    return url.replace(/^http:\/\//i, "https://");
  }
  return url;
};

const API_BASE_URL = normalizeApiBaseUrl(rawApiBaseUrl);

const METHODS_WITH_BODY = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: false,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Collapses accidental double slashes on relative request URLs cleanly.
 */
const normalizeRequestPath = (url = "") => {
  if (!url || /^https?:\/\//i.test(url)) return url;
  return `/${String(url).replace(/^\/+/, "").replace(/\/{2,}/g, "/")}`;
};

/**
 * Resolves relative `/api/...?...` path+query matching Express `req.originalUrl`.
 */
const resolvePathWithQuery = (config) => {
  const fullUri = apiClient.getUri(config);
  try {
    const parsed = new URL(fullUri, API_BASE_URL);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return config.url || "/";
  }
};

/**
 * Request interceptor - Adds Firebase ID token, optional payload encryption,
 * and optional HMAC-SHA256 anti-replay signing headers.
 */
apiClient.interceptors.request.use(
  async (config) => {
    if (config.url) {
      config.url = normalizeRequestPath(config.url);
    }

    // 1. Attach verified Firebase ID token when signed in
    try {
      const auth = getAuth();
      await auth.authStateReady();
      const user = auth.currentUser;
      if (user && !config.headers?.Authorization) {
        const token = await user.getIdToken();
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Silently continue without token if auth fails
    }

    const method = (config.method || "GET").toUpperCase();
    const isMultipart =
      typeof FormData !== "undefined" && config.data instanceof FormData;

    // 2. Serialize body cleanly so encryption & HMAC signature operate on exact wire bytes
    let wireBodyText = "";
    if (!isMultipart && METHODS_WITH_BODY.has(method) && config.data !== undefined) {
      if (securityConfig.payloadEncryptionEnabled) {
        const payloadObj =
          typeof config.data === "string" ? JSON.parse(config.data) : config.data;
        const envelope = await encryptJsonPayload(payloadObj, securityConfig);
        wireBodyText = JSON.stringify(envelope);
        config.data = wireBodyText;
        config.headers = config.headers || {};
        config.headers["X-Payload-Encrypted"] = "1";
      } else {
        wireBodyText =
          typeof config.data === "string"
            ? config.data
            : JSON.stringify(config.data);
        config.data = wireBodyText;
      }
    }

    // 3. Attach anti-replay HMAC signature headers when enabled
    if (securityConfig.requestSigningEnabled) {
      const pathWithQuery = resolvePathWithQuery(config);
      const sigHeaders = await signRequestHeaders({
        method,
        pathWithQuery,
        bodyText: wireBodyText,
        isMultipart,
        signingSecret: securityConfig.requestSigningSecret,
      });
      config.headers = {
        ...config.headers,
        ...sigHeaders,
      };
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Decrypts response payloads transparently if encrypted by server.
 */
const maybeDecryptPayload = async (data) => {
  if (!isEncryptedEnvelope(data)) return data;
  if (!securityConfig.payloadEncryptionKey) {
    throw new Error("Encrypted response received without VITE_PAYLOAD_ENCRYPTION_KEY");
  }
  return decryptJsonPayload(data, securityConfig);
};

/**
 * Response interceptor - Decrypts payloads and normalizes responses/errors
 */
apiClient.interceptors.response.use(
  async (response) => {
    return maybeDecryptPayload(response.data);
  },
  async (error) => {
    if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    const errorResponse = {
      success: false,
      message: "An unexpected error occurred",
      status: 500,
      data: null,
    };

    if (error.response) {
      let payload = error.response.data;
      try {
        payload = await maybeDecryptPayload(payload);
      } catch {
        // Keep original payload if decryption fails on error response
      }
      errorResponse.message = payload?.message || error.message;
      errorResponse.status = error.response.status;
      errorResponse.data = payload;
    } else if (error.request) {
      errorResponse.message = "No response from server. Check your connection.";
      errorResponse.status = 0;
    } else {
      errorResponse.message = error.message;
    }

    return Promise.reject(errorResponse);
  },
);

export default apiClient;
