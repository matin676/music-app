/**
 * Album Controller
 *
 * Handles HTTP request/response for album operations.
 * Delegates business logic to AlbumService.
 */
const Album = require("../../models/album");
const albumService = require("../services/album.service");
const ApiResponse = require("../utils/apiResponse");
const { invalidate } = require("../utils/cache");
const { cleanupUnusedAsset } = require("../utils/cloudinaryHelper");

/**
 * @route   POST /api/albums/save
 * @desc    Create a new album (Admin only)
 * @access  Private/Admin
 */
const create = async (req, res) => {
  const { name, imageURL, artist, artistId, description, releaseYear } = req.body;

  if (!name) {
    return ApiResponse.validationError(res, null, "Album name is required");
  }

  const savedAlbum = await albumService.create({
    name,
    imageURL,
    artist,
    artistId,
    description,
    releaseYear,
  });
  invalidate.albums();

  return ApiResponse.created(res, savedAlbum, "Album created successfully");
};

/**
 * @route   GET /api/albums/getone/:id
 * @desc    Get a single album by ID
 * @access  Public
 */
const getOne = async (req, res) => {
  const album = await albumService.getById(req.params.id);

  if (!album) {
    return ApiResponse.notFound(res, "Album not found");
  }

  return ApiResponse.success(res, album, "Album retrieved successfully");
};

/**
 * @route   GET /api/albums/getall
 * @desc    Get all albums
 * @access  Public
 */
const getAll = async (req, res) => {
  const { page, limit } = req.query;
  const albums = await albumService.getAll({ page, limit });
  return ApiResponse.success(res, albums, "Albums retrieved successfully");
};

/**
 * @route   PUT /api/albums/update/:id
 * @desc    Update an album (Admin only) - Also updates album name in all songs
 * @access  Private/Admin
 */
const update = async (req, res) => {
  const existingAlbum = await Album.findById(req.params.id).lean();
  if (!existingAlbum) {
    return ApiResponse.notFound(res, "Album not found");
  }

  const { name, imageURL, artist, artistId, description, releaseYear } = req.body;

  const updatedAlbum = await albumService.update(req.params.id, {
    name,
    imageURL,
    artist,
    artistId,
    description,
    releaseYear,
  });

  if (!updatedAlbum) {
    return ApiResponse.notFound(res, "Album not found");
  }

  if (
    existingAlbum.imageURL &&
    existingAlbum.imageURL !== updatedAlbum.imageURL
  ) {
    cleanupUnusedAsset(existingAlbum.imageURL, "image").catch(() => {});
  }

  invalidate.albums();
  invalidate.songs();
  return ApiResponse.success(res, updatedAlbum, "Album updated successfully");
};

/**
 * @route   DELETE /api/albums/delete/:id
 * @desc    Delete an album and its associated Cloudinary asset (Admin only)
 * @access  Private/Admin
 */
const deleteAlbum = async (req, res) => {
  const album = await albumService.getById(req.params.id);
  
  if (!album) {
    return ApiResponse.notFound(res, "Album not found");
  }

  // Attempt to delete Cloudinary asset if it exists
  const { deleteCloudinaryAsset, isCloudinaryUrl } = require("../utils/cloudinaryHelper");
  if (album.imageURL && isCloudinaryUrl(album.imageURL)) {
    await deleteCloudinaryAsset(album.imageURL, "image").catch(() => {});
  }

  // Delete from database
  await albumService.delete(req.params.id);
  invalidate.albums();
  invalidate.songs();

  return ApiResponse.success(res, null, "Album deleted successfully");
};

module.exports = {
  create,
  getOne,
  getAll,
  update,
  delete: deleteAlbum,
};
