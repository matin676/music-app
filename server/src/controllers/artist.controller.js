/**
 * Artist Controller
 *
 * Handles HTTP request/response for artist operations.
 * Delegates business logic to ArtistService.
 */
const Artist = require("../../models/artist");
const artistService = require("../services/artist.service");
const ApiResponse = require("../utils/apiResponse");
const { invalidate } = require("../utils/cache");
const { cleanupUnusedAsset } = require("../utils/cloudinaryHelper");

/**
 * @route   POST /api/artists/save
 * @desc    Create a new artist (Admin only)
 * @access  Private/Admin
 */
const create = async (req, res) => {
  const {
    name,
    imageURL,
    twitter,
    instagram,
    description,
    spotifyId,
    verified,
  } = req.body;

  if (!name) {
    return ApiResponse.validationError(res, null, "Artist name is required");
  }

  const savedArtist = await artistService.create({
    name,
    imageURL,
    twitter,
    instagram,
    description,
    spotifyId,
    verified,
  });
  invalidate.artists();

  return ApiResponse.created(res, savedArtist, "Artist created successfully");
};

/**
 * @route   GET /api/artists/getone/:id
 * @desc    Get a single artist by ID
 * @access  Public
 */
const getOne = async (req, res) => {
  const artist = await artistService.getById(req.params.id);

  if (!artist) {
    return ApiResponse.notFound(res, "Artist not found");
  }

  return ApiResponse.success(res, artist, "Artist retrieved successfully");
};

/**
 * @route   GET /api/artists/getall
 * @desc    Get all artists
 * @access  Public
 */
const getAll = async (req, res) => {
  const { page, limit, sort } = req.query;
  const artists = await artistService.getAll({ page, limit, sort });
  return ApiResponse.success(res, artists, "Artists retrieved successfully");
};

/**
 * @route   PUT /api/artists/update/:id
 * @desc    Update an artist (Admin only) - Also updates artist name in all songs
 * @access  Private/Admin
 */
const update = async (req, res) => {
  const existingArtist = await Artist.findById(req.params.id).lean();
  if (!existingArtist) {
    return ApiResponse.notFound(res, "Artist not found");
  }

  const {
    name,
    imageURL,
    twitter,
    instagram,
    description,
    spotifyId,
    verified,
  } = req.body;

  const updatedArtist = await artistService.update(req.params.id, {
    name,
    imageURL,
    twitter,
    instagram,
    description,
    spotifyId,
    verified,
  });

  if (!updatedArtist) {
    return ApiResponse.notFound(res, "Artist not found");
  }

  if (
    existingArtist.imageURL &&
    existingArtist.imageURL !== updatedArtist.imageURL
  ) {
    cleanupUnusedAsset(existingArtist.imageURL, "image").catch(() => {});
  }

  invalidate.artists();
  invalidate.albums();
  invalidate.songs();
  return ApiResponse.success(res, updatedArtist, "Artist updated successfully");
};

/**
 * @route   DELETE /api/artists/delete/:id
 * @desc    Delete an artist and its associated Cloudinary asset (Admin only)
 * @access  Private/Admin
 */
const deleteArtist = async (req, res) => {
  const artist = await artistService.getById(req.params.id);
  
  if (!artist) {
    return ApiResponse.notFound(res, "Artist not found");
  }

  // Attempt to delete Cloudinary asset if it exists
  const { deleteCloudinaryAsset, isCloudinaryUrl } = require("../utils/cloudinaryHelper");
  if (artist.imageURL && isCloudinaryUrl(artist.imageURL)) {
    await deleteCloudinaryAsset(artist.imageURL, "image").catch(() => {});
  }

  // Delete from database
  await artistService.delete(req.params.id);
  invalidate.artists();
  invalidate.albums();
  invalidate.songs();

  return ApiResponse.success(res, null, "Artist deleted successfully");
};

module.exports = {
  create,
  getOne,
  getAll,
  update,
  delete: deleteArtist,
};
