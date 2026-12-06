/**
 * Authentication Middleware
 * Verifies Firebase ID tokens and attaches user data to request.
 *
 * SECURITY: Applied to all protected routes.
 * Decodes the Firebase ID token (with revocation check) and looks up
 * the corresponding MongoDB user record.
 */
const { getFirebaseAuth } = require("../../config/firebase.config");
const { securityConfig } = require("../../config/security");
const User = require("../../models/user");

const extractBearerToken = (authHeader) => {
  if (!authHeader || typeof authHeader !== "string") return null;
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
};

const verifyTokenAndLoadUser = async (token) => {
  const firebaseAuth = getFirebaseAuth();

  // checkRevoked = true ensures revoked refresh tokens / disabled sessions fail
  const decodedToken = await firebaseAuth.verifyIdToken(token, true);
  const signInProvider = decodedToken.firebase?.sign_in_provider;
  if (signInProvider && signInProvider !== "google.com") {
    const err = new Error("Only Google sign-in is supported");
    err.code = "auth/unsupported-provider";
    throw err;
  }

  if (securityConfig.requireEmailVerified && !decodedToken.email_verified) {
    const err = new Error("Email address must be verified");
    err.code = "auth/email-not-verified";
    throw err;
  }

  const firebaseUid = decodedToken.uid || decodedToken.user_id;

  const dbUser = await User.findOne({ user_id: firebaseUid })
    .select("_id role user_id email name imageURL")
    .lean();

  return {
    uid: firebaseUid,
    user_id: firebaseUid,
    email: decodedToken.email,
    name: decodedToken.name,
    picture: decodedToken.picture,
    email_verified: Boolean(decodedToken.email_verified),
    _id: dbUser?._id?.toString() || null,
    role: dbUser?.role || "member",
  };
};

/**
 * Middleware to authenticate requests using Firebase ID tokens
 */
const authenticate = async (req, res, next) => {
  const token = extractBearerToken(req.headers.authorization);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
      error: "Missing or malformed authorization header",
      timestamp: new Date().toISOString(),
    });
  }

  try {
    req.user = await verifyTokenAndLoadUser(token);
    return next();
  } catch (error) {
    if (error.code === "auth/service-unavailable") {
      return res.status(503).json({
        success: false,
        message: "Authentication service unavailable",
        error: error.code,
        timestamp: new Date().toISOString(),
      });
    }

    const errorMessages = {
      "auth/id-token-expired": "Token has expired. Please sign in again.",
      "auth/id-token-revoked": "Token has been revoked. Please sign in again.",
      "auth/user-disabled": "This account has been disabled.",
      "auth/email-not-verified": "Please verify your email address to continue.",
      "auth/unsupported-provider": "Please sign in with Google to continue.",
      "auth/argument-error": "Invalid token format.",
    };

    const message = errorMessages[error.code] || "Invalid authentication token";

    return res.status(401).json({
      success: false,
      message,
      error: error.code || "auth/invalid-token",
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Optional authentication - doesn't fail if no token, just doesn't set req.user
 */
const optionalAuth = async (req, res, next) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return next();

  try {
    req.user = await verifyTokenAndLoadUser(token);
  } catch {
    // Silently continue without user for optional auth
  }

  return next();
};

const requireRegisteredUser = (req, res, next) => {
  if (!req.user?._id) {
    return res.status(403).json({
      success: false,
      code: "USER_PROFILE_REQUIRED",
      message: "User account is not initialized. Please sign in again.",
      timestamp: new Date().toISOString(),
    });
  }
  return next();
};

module.exports = {
  authenticate,
  optionalAuth,
  requireRegisteredUser,
  extractBearerToken,
};
