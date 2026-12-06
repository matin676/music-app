/**
 * Playlist Validation Schemas (Zod)
 */
const { z } = require("zod");
const { objectIdSchema, safeMediaUrlSchema } = require("./common.schema");

const createPlaylistSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Playlist name is required")
      .max(100, "Playlist name must be less than 100 characters"),
    description: z
      .string()
      .trim()
      .max(500, "Description must be less than 500 characters")
      .optional()
      .default(""),
    imageURL: safeMediaUrlSchema.optional(),
    songs: z.array(objectIdSchema).max(500).optional().default([]),
    isPublic: z.boolean().optional().default(false),
  })
  .strip();

const updatePlaylistSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Playlist name is required")
      .max(100)
      .optional(),
    description: z.string().trim().max(500).optional(),
    imageURL: safeMediaUrlSchema.optional(),
    isPublic: z.boolean().optional(),
  })
  .strip();

const playlistSongSchema = z
  .object({
    songId: objectIdSchema,
  })
  .strip();

module.exports = {
  createPlaylistSchema,
  updatePlaylistSchema,
  playlistSongSchema,
  objectId: objectIdSchema,
};
