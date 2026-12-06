/**
 * Validation Middleware
 *
 * Generic middleware factory for Zod schema validation.
 * Compatible with Zod v3 and v4 (error.issues).
 */
const ApiResponse = require("../utils/apiResponse");

const formatZodIssues = (error) => {
  const issues = error?.issues || error?.errors || [];
  return issues.map((err) => ({
    field: Array.isArray(err.path) ? err.path.join(".") : "",
    message: err.message,
  }));
};

/**
 * Creates a validation middleware for the request body
 * @param {import('zod').ZodSchema} schema - Zod schema to validate against
 */
const validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return ApiResponse.badRequest(
        res,
        "Validation failed",
        formatZodIssues(result.error),
      );
    }
    req.body = result.data;
    return next();
  };
};

/**
 * Creates a validation middleware for query parameters
 * @param {import('zod').ZodSchema} schema - Zod schema to validate against
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return ApiResponse.badRequest(
        res,
        "Invalid query parameters",
        formatZodIssues(result.error),
      );
    }
    req.query = result.data;
    return next();
  };
};

/**
 * Creates a validation middleware for route parameters
 * @param {import('zod').ZodSchema} schema - Zod schema to validate against
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return ApiResponse.badRequest(
        res,
        "Invalid route parameters",
        formatZodIssues(result.error),
      );
    }
    req.params = result.data;
    return next();
  };
};

module.exports = {
  validateBody,
  validateQuery,
  validateParams,
};
