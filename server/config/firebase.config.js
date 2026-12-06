require("dotenv/config");
const crypto = require("crypto");
const { JWT } = require("google-auth-library");
const { initializeApp, getApps, getApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const logger = require("../src/utils/logger");

const FIREBASE_ADMIN_SCOPES = [
  "https://www.googleapis.com/auth/cloud-platform",
  "https://www.googleapis.com/auth/firebase.database",
  "https://www.googleapis.com/auth/firebase.messaging",
  "https://www.googleapis.com/auth/identitytoolkit",
  "https://www.googleapis.com/auth/userinfo.email",
];

function createJwtCredential(rawConfig) {
  const projectId = rawConfig.project_id || rawConfig.projectId;
  const clientEmail = rawConfig.client_email || rawConfig.clientEmail;
  const rawKey = rawConfig.private_key || rawConfig.privateKey;
  const privateKeyId = rawConfig.private_key_id || rawConfig.privateKeyId;
  const universeDomain = rawConfig.universe_domain || rawConfig.universeDomain;

  if (!projectId || !clientEmail || !rawKey) {
    return null;
  }

  const privateKey = String(rawKey).replace(/\\n/g, "\n");
  // Validate private key eagerly so malformed keys fail fast at startup
  crypto.createPrivateKey(privateKey);

  // Use google-auth-library `JWT` constructor directly instead of `cert()` / deprecated `fromJSON`
  const jwtClient = new JWT({
    email: clientEmail,
    key: privateKey,
    keyId: privateKeyId,
    scopes: FIREBASE_ADMIN_SCOPES,
    ...(universeDomain && { universeDomain }),
  });

  return {
    projectId,
    clientEmail,
    privateKey,
    getProjectId: async () => projectId,
    getServiceAccountEmail: async () => clientEmail,
    getAccessToken: async () => {
      await jwtClient.getAccessToken();
      const credentials = jwtClient.credentials || {};
      const accessToken = credentials.access_token;
      const expiryDate = credentials.expiry_date;

      if (typeof accessToken !== "string") {
        throw new Error(
          "Failed to obtain Google OAuth2 access token from JWT credential.",
        );
      }

      return {
        ...credentials,
        access_token: accessToken,
        expires_in:
          typeof expiryDate === "number"
            ? Math.max(0, Math.floor((expiryDate - Date.now()) / 1000))
            : 3600,
      };
    },
  };
}

function buildCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      const cred = createJwtCredential(parsed);
      if (!cred) {
        logger.warn(
          "FIREBASE_SERVICE_ACCOUNT is missing required service account fields.",
        );
      }
      return cred;
    } catch (err) {
      logger.error("Invalid FIREBASE_SERVICE_ACCOUNT JSON:", err);
      return null;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    logger.warn(
      "Firebase Admin credentials incomplete (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY). Auth verification will be unavailable.",
    );
    return null;
  }

  try {
    return createJwtCredential({
      project_id: projectId,
      private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
      private_key: privateKey,
      client_email: clientEmail,
      universe_domain: process.env.FIREBASE_UNIVERSE_DOMAIN || "googleapis.com",
    });
  } catch (err) {
    logger.error("Invalid Firebase Admin private key:", err);
    return null;
  }
}

let firebaseApp = getApps().length > 0 ? getApp() : null;

if (!firebaseApp) {
  const credential = buildCredential();
  if (credential) {
    try {
      firebaseApp = initializeApp({
        credential,
        projectId: credential.projectId,
      });
      logger.info("Firebase Admin SDK v14 initialized (JWT credential)");
    } catch (error) {
      logger.error("Error initializing Firebase Admin SDK:", error);
    }
  }
}

const isFirebaseReady = () => getApps().length > 0;

const getFirebaseAuth = () => {
  if (!isFirebaseReady()) {
    const err = new Error("Authentication service unavailable");
    err.code = "auth/service-unavailable";
    throw err;
  }
  return getAuth(getApp());
};

module.exports = {
  firebaseApp,
  isFirebaseReady,
  getFirebaseAuth,
};
