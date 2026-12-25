import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import useUserStore from "@/stores/useUserStore";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { playlistsApi, uploadApi } from "@/services/api";
import toast from "react-hot-toast";
import { MODAL_CARD_VARIANTS } from "@/utils/motion";
import SEO from "@/modules/shared/SEO";

export function FileUploader({ setImageURL, isLoading, setProgress }) {
  // ... existing FileUploader code ...
  const uploadFile = async (e) => {
    const imageFile = e.target.files[0];
    if (!imageFile) return;

    isLoading(true);

    try {
      const response = await uploadApi.uploadImage(imageFile, setProgress);
      setImageURL(response.secure_url);
      setProgress(0);
      toast.success("Image uploaded successfully");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "File upload failed");
    } finally {
      isLoading(false);
    }
  };

  return (
    <label className="relative aspect-square w-full bg-surface-card rounded-[24px] flex flex-col items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-white/[0.14] hover:border-teal-500/65 transition-all hover:bg-surface-high group">
      <div className="flex flex-col items-center gap-3 text-zinc-500 group-hover:opacity-20 transition-opacity">
        <span className="material-symbols-outlined text-5xl font-light">
          add_photo_alternate
        </span>
        <span className="text-xs font-medium text-zinc-400">Upload cover art</span>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <span className="material-symbols-outlined text-3xl text-teal-400">
          upload
        </span>
        <span className="text-xs font-semibold text-white tracking-wide">
          Choose photo
        </span>
      </div>
      <input type="file" accept="image/*" hidden onChange={uploadFile} />
    </label>
  );
}

export default function AddNewPlaylist() {
  const { user } = useUserStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [playlistName, setPlaylistName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [playlistProgress, setPlaylistProgress] = useState(0);
  const [playlistCoverImage, setPlaylistCoverImage] = useState(null);

  const deleteImageObject = async (songURL) => {
    if (!songURL) return;
    setIsUploading(true);
    
    try {
      await uploadApi.deleteAsset(songURL, "image");
      setPlaylistCoverImage(null);
      toast.success("Image removed successfully");
    } catch (error) {
      console.error(error);
      toast.error("Failed to remove image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (playlistCoverImage) {
      deleteImageObject(playlistCoverImage);
    }
    navigate(-1);
  };

  const handleSavePlaylist = () => {
    if (!playlistName) {
      toast.error("Playlist name is required");
      return;
    }

    const toastId = toast.loading("Creating playlist...");

    const data = {
      name: playlistName,
      imageURL: playlistCoverImage || "/logo512.png",
      songs: [],
      user: user?._id,
      isPublic,
      description,
    };

    playlistsApi
      .create(data)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
        toast.success("Playlist created!", { id: toastId });
        navigate("/userprofile", { replace: true });
      })
      .catch((error) => {
        toast.error(error?.message || "Failed to create playlist", {
          id: toastId,
        });
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 backdrop-blur-xl p-4">
      <SEO
        title="Create New Playlist"
        description="Create a new custom playlist on Apna Player"
      />

      {/* Modal Container */}
      <motion.div
        variants={MODAL_CARD_VARIANTS}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative w-full max-w-2xl bg-surface-low rounded-[28px] shadow-[0_28px_80px_rgba(0,0,0,0.95)] border border-white/12 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-white/8">
          <h2 className="font-display text-xl md:text-2xl font-bold tracking-tight text-white">
            Create Playlist
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-surface-card hover:bg-surface-high border border-white/8 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Modal Content Grid */}
        <div className="p-6 md:p-8 flex flex-col md:flex-row gap-6 md:gap-8 items-start">
          {/* Left: Image Upload */}
          <div className="w-44 mx-auto md:mx-0 md:w-56 shrink-0 flex flex-col gap-4">
            {isUploading ? (
              <div className="aspect-square w-full bg-surface-card rounded-[24px] border border-white/8 flex flex-col items-center justify-center">
                <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mb-2" />
                <p className="text-xs text-zinc-400 font-mono">
                  {Math.round(playlistProgress)}% Uploading
                </p>
              </div>
            ) : !playlistCoverImage ? (
              <FileUploader
                setImageURL={setPlaylistCoverImage}
                isLoading={setIsUploading}
                setProgress={setPlaylistProgress}
              />
            ) : (
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden group shadow-lg border border-white/8">
                <img
                  src={playlistCoverImage}
                  alt="Cover Preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    type="button"
                    aria-label="Remove cover image"
                    className="bg-red-500/90 hover:bg-red-500 text-white p-2.5 rounded-full backdrop-blur-sm transition-colors"
                    onClick={() => deleteImageObject(playlistCoverImage)}
                  >
                    <span className="material-symbols-outlined text-xl">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Form Fields */}
          <div className="flex-1 w-full flex flex-col gap-4">
            {/* Playlist Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Name *
              </label>
                <input
                type="text"
                aria-label="Playlist name"
                className="w-full bg-surface-card border border-white/9 rounded-2xl h-11 px-4 text-white placeholder:text-zinc-500 focus:border-teal-500/70 focus:ring-2 focus:ring-teal-500/20 transition-all text-sm font-medium outline-none"
                placeholder="My Playlist #1"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="flex flex-col gap-1.5 grow">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Description
              </label>
              <textarea
                aria-label="Playlist description"
                className="w-full bg-surface-card border border-white/9 rounded-2xl p-3.5 text-white placeholder:text-zinc-500 focus:border-teal-500/70 focus:ring-2 focus:ring-teal-500/20 transition-all text-sm resize-none min-h-28 outline-none"
                placeholder="Add an optional description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Privacy Toggle */}
            <div className="flex items-center justify-between pt-2">
              <div className="flex flex-col">
                <span className="text-white text-sm font-semibold">
                  Visibility
                </span>
                <span className="text-zinc-500 text-xs">
                  Who can discover this playlist?
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                <div className="w-34 h-9 flex items-center bg-surface-card border border-white/9 rounded-full relative p-1 overflow-hidden">
                  <div
                    className={`absolute w-1/2 h-7 bg-teal-500 rounded-full shadow-sm transition-transform duration-200 ease-out ${
                      isPublic ? "translate-x-[calc(100%-4px)]" : "translate-x-0"
                    }`}
                  />
                  <div
                    className={`z-10 w-1/2 text-center text-xs font-bold transition-colors ${
                      !isPublic ? "text-black" : "text-zinc-400"
                    }`}
                  >
                    Private
                  </div>
                  <div
                    className={`z-10 w-1/2 text-center text-xs font-bold transition-colors ${
                      isPublic ? "text-black" : "text-zinc-400"
                    }`}
                  >
                    Public
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-6 md:px-8 py-4 bg-black/50 border-t border-white/8">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 h-10 rounded-full text-sm font-semibold text-zinc-400 hover:text-white hover:bg-surface-high transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSavePlaylist}
            disabled={isUploading}
            className="px-7 h-10 rounded-full bg-teal-500 hover:bg-teal-400 text-black text-sm font-bold shadow-[0_6px_22px_rgba(20,184,166,0.3)] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Create Playlist
          </button>
        </div>
      </motion.div>
    </div>
  );
}
