/**
 * Song Validation Schemas (Zod)
 */
const { z } = require("zod");
const { objectIdSchema, safeMediaUrlSchema } = require("./common.schema");

const moodTypes = [
  "happy",
  "sad",
  "energetic",
  "calm",
  "romance",
  "romantic",
  "party",
  "focus",
  "chill",
  "sleep",
  "workout",
];

const stringOrArray = z.union([
  z.string().trim().max(300),
  z.array(z.string().trim().max(100)).max(25),
]);

const genresArraySchema = z.union([
  z.string().trim().min(1, "Genre cannot be empty").max(300),
  z
    .array(z.string().trim().min(1, "Genre cannot be empty").max(60))
    .min(1, "At least one genre is required")
    .max(15),
]);

const baseSongFields = {
  name: z
    .string()
    .trim()
    .min(1, "Song name is required")
    .max(200, "Song name must be less than 200 characters"),
  imageURL: safeMediaUrlSchema,
  songURL: safeMediaUrlSchema,
  album: z.string().trim().max(200).optional().nullable(),
  artists: z
    .array(objectIdSchema)
    .min(1, "At least one artist is required")
    .max(20),
  artist: stringOrArray.optional(),
  artistId: objectIdSchema.optional().nullable(),
  language: z.string().trim().max(50).optional(),
  genres: genresArraySchema,
  category: stringOrArray.optional(),
  mood: z
    .union([
      z.string().trim().max(200),
      z.array(z.enum(moodTypes)).max(10),
    ])
    .optional(),
  lyrics: z.string().trim().max(20000).optional(),
  credits: stringOrArray.optional(),
  duration: z.coerce.number().min(0).max(86400).optional().nullable(),
  isPublic: z.boolean().optional().default(true),
};

const createSongSchema = z
  .object({
    ...baseSongFields,
    artists: baseSongFields.artists.optional(),
    genres: genresArraySchema.optional(),
  })
  .strip()
  .refine(
    (data) =>
      (Array.isArray(data.artists) && data.artists.length > 0) ||
      (Array.isArray(data.artist) ? data.artist.length > 0 : Boolean(data.artist?.trim())),
    {
      message: "At least one artist is required",
      path: ["artists"],
    },
  );

const updateSongSchema = z
  .object(baseSongFields)
  .partial()
  .strip();

module.exports = {
  createSongSchema,
  updateSongSchema,
  objectId: objectIdSchema,
};
