/**
 * Schema Index
 *
 * Re-exports all Zod validation schemas
 */
const commonSchemas = require("./common.schema");
const songSchemas = require("./song.schema");
const playlistSchemas = require("./playlist.schema");

module.exports = {
  ...commonSchemas,
  ...songSchemas,
  ...playlistSchemas,
};
