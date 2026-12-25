/**
 * Apna Player Server
 *
 * Express 5 server with MongoDB, Firebase Authentication, and Cloudinary Media
 *
 * ARCHITECTURE:
 * - All routes use standardized ApiResponse format
 * - Protected routes use authenticate/requireAdmin middleware
 * - Security headers via Helmet, gzip/brotli compression, rate limiting, CORS allowlist
 * - Global error handler catches all unhandled errors
 */
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const mongoose = require("mongoose");
require("dotenv/config");

const logger = require("./src/utils/logger");
const {
  securityConfig,
  validateSecurityConfig,
} = require("./config/security");

const {
  errorHandler,
  generalLimiter,
  authLimiter,
  sanitizeRequest,
  verifyRequestSignature,
  payloadEncryptionMiddleware,
} = require("./src/middleware");

const app = express();
const isProd = securityConfig.isProd;

// Trust reverse proxy in production (Render, Railway, Fly, Nginx, etc.)
if (isProd) {
  app.set("trust proxy", 1);
}

// Security headers (allow cross-origin API/media consumption from Netlify frontend)
app.use(
  helmet({
    contentSecurityPolicy: isProd ? undefined : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  }),
);

// Strict CORS allowlist (runs before body parsing, rate limiting, and auth/signing checks)
const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser clients (health checks, native mobile apps, curl) without Origin header
    if (!origin) return callback(null, true);
    if (securityConfig.allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    logger.warn(`CORS blocked origin: ${origin}`);
    return callback(new Error("Origin not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Accept",
    "X-Requested-With",
    "Cache-Control",
    "X-Timestamp",
    "X-Nonce",
    "X-Signature",
    "X-Payload-Encrypted",
  ],
  exposedHeaders: ["X-Payload-Encrypted"],
  // Auth uses Firebase Bearer tokens in Authorization header rather than cookies
  credentials: false,
  maxAge: 600,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options("/{*splat}", cors(corsOptions));

// Response compression
app.use(compression());

app.use(
  express.json({
    limit: securityConfig.bodyLimit,
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(
  express.urlencoded({
    extended: true,
    limit: securityConfig.bodyLimit,
  }),
);

// Sanitize inputs against NoSQL operator / prototype injection
app.use(sanitizeRequest);

// Structured request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    const msg = `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`;
    if (res.statusCode >= 500) logger.error(msg);
    else if (res.statusCode >= 400) logger.warn(msg);
    else logger.info(msg);
  });
  next();
});

// Apply general rate limiter, optional HMAC signature check, and flag-controlled payload encryption
app.use("/api", generalLimiter);
app.use("/api", verifyRequestSignature);
app.use("/api", payloadEncryptionMiddleware);

// Root & Health check endpoints
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Apna Player API is running",
    version: "2.1.0",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health", (req, res) => {
  const dbReadyState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  const isHealthy = dbReadyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? "ok" : "degraded",
    uptime: Math.round(process.uptime()),
    database: dbStatusMap[dbReadyState] || "unknown",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
const userRoute = require("./routes/auth");
const artistsRoutes = require("./routes/artist");
const albumsRoutes = require("./routes/albums");
const songRoutes = require("./routes/songs");
const playlistRoutes = require("./routes/playlist");
const discoverRoutes = require("./routes/discover");
const recommendationsRoutes = require("./routes/recommendations");
const adminRoutes = require("./routes/admin");
const uploadRoutes = require("./routes/upload");

app.use("/api/users", authLimiter, userRoute);
app.use("/api/artists", artistsRoutes);
app.use("/api/albums", albumsRoutes);
app.use("/api/songs", songRoutes);
app.use("/api/playlists", playlistRoutes);
app.use("/api/discover", discoverRoutes);
app.use("/api/recommendations", recommendationsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/upload", uploadRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    timestamp: new Date().toISOString(),
  });
});

// Global error handler (MUST be last middleware)
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
let server;

async function startServer() {
  validateSecurityConfig();

  if (!process.env.DB_STRING) {
    logger.error("DB_STRING environment variable is not set. Exiting.");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.DB_STRING);
    logger.info("Connected to MongoDB");
    logger.info(
      `Security posture: payloadEncryption=${securityConfig.payloadEncryptionEnabled}, requestSigning=${securityConfig.requestSigningEnabled}, corsOrigins=${securityConfig.allowedOrigins.size}`,
    );

    server = app.listen(PORT, "0.0.0.0", () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    logger.error("MongoDB connection error:", error);
    process.exit(1);
  }
}

// Graceful shutdown
async function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    logger.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      logger.info("HTTP server closed");
    }
    await mongoose.connection.close();
    logger.info("MongoDB connection closed");
    process.exit(0);
  } catch (error) {
    logger.error("Error during shutdown:", error);
    process.exit(1);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled Promise Rejection:", reason);
});

if (require.main === module) {
  startServer();
}

module.exports = app;
