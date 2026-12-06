/**
 * Common & Domain Validation Schemas (Zod)
 */
const { z } = require("zod");
const { isSafeMediaUrl } = require("../utils/cloudinaryHelper");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid ObjectId format");

const safeMediaUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL exceeds maximum length")
  .refine((val) => isSafeMediaUrl(val, { allowRelative: true }), {
    message: "Invalid or unsafe media URL",
  });

const optionalSafeMediaUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL exceeds maximum length")
  .refine((val) => val === "" || isSafeMediaUrl(val, { allowRelative: true }), {
    message: "Invalid or unsafe media URL",
  })
  .optional();

// Route parameter schemas
const idParamSchema = z.object({ id: objectIdSchema });
const userIdParamSchema = z.object({ userId: objectIdSchema });
const songIdParamSchema = z.object({ songId: objectIdSchema });
const userArtistParamSchema = z.object({
  userId: objectIdSchema,
  artistId: objectIdSchema,
});

// User schemas
const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100).optional(),
    email: z.string().trim().email("Invalid email format").max(200).optional(),
    imageURL: optionalSafeMediaUrlSchema,
  })
  .strip();

const updateRoleSchema = z
  .object({
    role: z.enum(["member", "user", "admin"]).optional(),
    data: z
      .object({
        role: z.enum(["member", "user", "admin"]),
      })
      .optional(),
  })
  .refine((v) => Boolean(v.role || v.data?.role), {
    message: "Role is required",
  });

const toggleFavouriteSchema = z
  .object({
    songId: objectIdSchema,
  })
  .strip();

// Album schemas
const releaseYearSchema = z
  .union([
    z.coerce.number().int().min(1900).max(2100),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((val) => (val === "" || val === null ? undefined : val));

const createAlbumSchema = z
  .object({
    name: z.string().trim().min(1, "Album name is required").max(200),
    imageURL: safeMediaUrlSchema,
    artist: z.string().trim().max(200).optional(),
    artistId: objectIdSchema.optional().nullable(),
    description: z.string().trim().max(2000).optional(),
    releaseYear: releaseYearSchema,
  })
  .strip();

const updateAlbumSchema = createAlbumSchema.partial().strip();

// Artist schemas
const createArtistSchema = z
  .object({
    name: z.string().trim().min(1, "Artist name is required").max(200),
    imageURL: safeMediaUrlSchema,
    twitter: z.string().trim().max(300).optional(),
    instagram: z.string().trim().max(300).optional(),
    description: z.string().trim().max(2000).optional(),
    spotifyId: z.string().trim().max(200).optional(),
    verified: z.boolean().optional(),
  })
  .strip();

const updateArtistSchema = createArtistSchema.partial().strip();

module.exports = {
  objectIdSchema,
  safeMediaUrlSchema,
  optionalSafeMediaUrlSchema,
  idParamSchema,
  userIdParamSchema,
  songIdParamSchema,
  userArtistParamSchema,
  updateProfileSchema,
  updateRoleSchema,
  toggleFavouriteSchema,
  createAlbumSchema,
  updateAlbumSchema,
  createArtistSchema,
  updateArtistSchema,
};
