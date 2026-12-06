/**
 * Winston Logger Configuration
 *
 * Centralized logging utility with:
 * - Console transport with colorized output (development)
 * - File transports for errors and combined logs (production)
 * - HTTP request logging integration
 */
const winston = require("winston");
const fs = require("fs");
const path = require("path");

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Custom log format
const logFormat = printf(({ level, message, timestamp, stack }) => {
  return `${timestamp} [${level}]: ${stack || message}`;
});

// Determine log level based on environment
const level = process.env.NODE_ENV === "production" ? "info" : "debug";

// Create logs directory path
const logsDir = path.join(__dirname, "../../logs");
if (process.env.NODE_ENV === "production" && !fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Create Winston logger instance
const logger = winston.createLogger({
  level,
  format: combine(
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    errors({ stack: true }),
    logFormat,
  ),
  defaultMeta: { service: "musicapp-api" },
  transports: [
    // Console transport (always enabled)
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        logFormat,
      ),
    }),
  ],
  // Don't exit on handled exceptions
  exitOnError: false,
});

// Add file transports in production
if (process.env.NODE_ENV === "production") {
  // Error log file
  logger.add(
    new winston.transports.File({
      filename: path.join(logsDir, "error.log"),
      level: "error",
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  );

  // Combined log file
  logger.add(
    new winston.transports.File({
      filename: path.join(logsDir, "combined.log"),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  );
}

// Stream for Morgan HTTP logging
logger.stream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

// Helper methods for common log patterns
logger.logRequest = (req, message = "Request received") => {
  logger.info(`${message} - ${req.method} ${req.originalUrl}`);
};

logger.logError = (error, context = "") => {
  logger.error(`${context ? context + ": " : ""}${error.message}`, {
    stack: error.stack,
  });
};

logger.logDb = (operation, collection, duration) => {
  logger.debug(`DB ${operation} on ${collection} - ${duration}ms`);
};

module.exports = logger;
