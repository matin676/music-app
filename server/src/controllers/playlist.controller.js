/**
 * Playlist Controller
 *
 * Handles HTTP request/response for playlist operations.
 * Delegates business logic to PlaylistService.
 */
const playlistService = require("../services/playlist.service");
const ApiResponse = require("../utils/apiResponse");
const { invalidate } = require("../utils/cache");

/**
 * @route   POST /api/playlists/savePlaylist
 * @desc    Create a new playlist
 * @access  Private
 */
const create = async (req, res) => {
  const { name, imageURL, songs, isPublic, description } = req.body;

  if (!name) {
    return ApiResponse.validationError(res, null, "Playlist name is required");
  }

  const savedPlaylist = await playlistService.create(req.user._id, {
    name,
    imageURL,
    songs,
    isPublic,
    description,
  });

  invalidate.playlists();
  return ApiResponse.created(
    res,
    savedPlaylist,
    "Playlist created successfully",
  );
};

/**
 * @route   GET /api/playlists/getall
 * @desc    Get all playlists for the authenticated user
 * @access  Private
 */
const getAll = async (req, res) => {
  const playlists = await playlistService.getUserPlaylists(req.user._id);
  return ApiResponse.success(
    res,
    playlists,
    "Playlists retrieved successfully",
  );
};

/**
 * @route   GET /api/playlists/public
 * @desc    Get all public playlists (for discovery)
 * @access  Public
 */
const getPublic = async (req, res) => {
  const { page, limit } = req.query;
  const result = await playlistService.getPublicPlaylists(page, limit);
  return ApiResponse.success(
    res,
    result,
    "Public playlists retrieved successfully",
  );
};

/**
 * @route   GET /api/playlists/getplaylist/:id
 * @desc    Get a single playlist by ID
 * @access  Private (owner only or public)
 */
const getById = async (req, res) => {
  const playlist = await playlistService.getById(req.params.id);

  if (!playlist) {
    return ApiResponse.notFound(res, "Playlist not found");
  }

  // Check ownership or public status
  if (
    playlist.user.toString() !== req.user._id.toString() &&
    !playlist.isPublic
  ) {
    return ApiResponse.forbidden(
      res,
      "You can only view your own playlists or public ones",
    );
  }

  return ApiResponse.success(res, playlist, "Playlist retrieved successfully");
};

/**
 * @route   GET /api/playlists/share/:shareId
 * @desc    Get a playlist by its share link (public access)
 * @access  Public
 */
const getByShareId = async (req, res) => {
  const playlist = await playlistService.getByShareId(req.params.shareId);

  if (!playlist) {
    return ApiResponse.notFound(res, "Playlist not found or link expired");
  }

  return ApiResponse.success(
    res,
    playlist,
    "Shared playlist retrieved successfully",
  );
};

/**
 * @route   POST /api/playlists/:id/share
 * @desc    Generate or get share link for a playlist
 * @access  Private (owner only)
 */
const generateShareLink = async (req, res) => {
  const result = await playlistService.generateShareLink(
    req.params.id,
    req.user._id,
  );

  if (!result) {
    return ApiResponse.notFound(res, "Playlist not found or unauthorized");
  }

  return ApiResponse.success(res, result, "Share link generated successfully");
};

/**
 * @route   DELETE /api/playlists/:id/share
 * @desc    Revoke share link for a playlist
 * @access  Private (owner only)
 */
const revokeShareLink = async (req, res) => {
  const success = await playlistService.revokeShareLink(
    req.params.id,
    req.user._id,
  );

  if (!success) {
    // Could correspond to not found or unauthorized, generic error message is safer
    return ApiResponse.notFound(res, "Playlist not found or unauthorized");
  }

  return ApiResponse.success(res, null, "Share link revoked successfully");
};

/**
 * @route   PUT /api/playlists/update/:id
 * @desc    Update playlist name, image, and visibility
 * @access  Private (owner only)
 */
const update = async (req, res) => {
  const { name, imageURL, isPublic, description } = req.body;

  // Only include defined values
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (imageURL !== undefined) updates.imageURL = imageURL;
  if (isPublic !== undefined) updates.isPublic = isPublic;
  if (description !== undefined) updates.description = description;

  const updatedPlaylist = await playlistService.update(
    req.params.id,
    req.user._id,
    updates,
  );

  if (!updatedPlaylist) {
    return ApiResponse.notFound(res, "Playlist not found or unauthorized");
  }

  invalidate.playlists();
  return ApiResponse.success(
    res,
    updatedPlaylist,
    "Playlist updated successfully",
  );
};

/**
 * @route   PUT /api/playlists/update/:id/add
 * @desc    Add a song to playlist
 * @access  Private (owner only)
 */
const addSong = async (req, res) => {
  const { songId } = req.body;

  if (!songId) {
    return ApiResponse.validationError(res, null, "Song ID is required");
  }

  const result = await playlistService.addSong(
    req.params.id,
    req.user._id,
    songId,
  );

  if (!result.success) {
    if (result.status === 404) return ApiResponse.notFound(res, result.message);
    return ApiResponse.error(res, result.message);
  }

  invalidate.playlists();
  return ApiResponse.success(res, result.playlist, result.message);
};

/**
 * @route   PUT /api/playlists/update/:id/remove
 * @desc    Remove a song from playlist
 * @access  Private (owner only)
 */
const removeSong = async (req, res) => {
  const { songId } = req.body;

  if (!songId) {
    return ApiResponse.validationError(res, null, "Song ID is required");
  }

  const updatedPlaylist = await playlistService.removeSong(
    req.params.id,
    req.user._id,
    songId,
  );

  if (!updatedPlaylist) {
    return ApiResponse.notFound(res, "Playlist not found or unauthorized");
  }

  invalidate.playlists();
  return ApiResponse.success(
    res,
    updatedPlaylist,
    "Song removed from playlist",
  );
};

/**
 * @route   DELETE /api/playlists/deleteplaylist/:id
 * @desc    Delete a playlist
 * @access  Private (owner only)
 */
const deletePlaylist = async (req, res) => {
  const result = await playlistService.delete(req.params.id, req.user._id);

  if (!result) {
    return ApiResponse.notFound(res, "Playlist not found or unauthorized");
  }

  invalidate.playlists();
  return ApiResponse.success(res, null, "Playlist deleted successfully");
};

module.exports = {
  create,
  getAll,
  getPublic,
  getById,
  getByShareId,
  generateShareLink,
  revokeShareLink,
  update,
  addSong,
  removeSong,
  delete: deletePlaylist,
};
