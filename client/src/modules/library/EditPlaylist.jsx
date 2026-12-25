import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { MODAL_CARD_VARIANTS } from "@/utils/motion";
import { uploadApi } from "@/services/api";
import { useUpdatePlaylist } from "@/hooks/queries/usePlaylistsQuery";

export default function EditPlaylist({ data, refreshData, closeModal }) {
  const [playlistName, setPlaylistName] = useState(data?.name || "");
  const [description, setDescription] = useState(data?.description || "");
  const [playlistImage, setPlaylistImage] = useState(data?.imageURL || "");
  const [isPublic, setIsPublic] = useState(Boolean(data?.isPublic));
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isImageLoading, setIsImageLoading] = useState(false);

  const updateMutation = useUpdatePlaylist();

  const deleteImageObject = async (songURL) => {
    if (!songURL) return;
    setIsImageLoading(true);
    try {
      if (songURL.includes("res.cloudinary.com")) {
        await uploadApi.deleteAsset(songURL, "image");
      }
      setPlaylistImage("");
      toast.success("Image removed");
    } catch {
      toast.error("Failed to remove image");
    } finally {
      setIsImageLoading(false);
    }
  };

  const uploadImage = async (e) => {
    const imageFile = e.target.files?.[0];
    if (!imageFile) return;

    setIsImageLoading(true);
    try {
      const response = await uploadApi.uploadImage(imageFile, setUploadProgress);
      setPlaylistImage(response.secure_url);
      setUploadProgress(0);
      toast.success("Cover image updated");
    } catch (error) {
      toast.error(error?.message || "Error uploading image");
    } finally {
      setIsImageLoading(false);
    }
  };

  const saveUpdates = async (e) => {
    e.preventDefault();
    if (!playlistName.trim()) {
      toast.error("Playlist name is required");
      return;
    }

    try {
      await updateMutation.mutateAsync({
        id: data._id,
        data: {
          name: playlistName.trim(),
          description: description.trim(),
          imageURL: playlistImage || "/logo512.png",
          isPublic,
        },
      });
      toast.success("Playlist updated");
      refreshData?.();
      closeModal();
    } catch {
      // Error toast handled by mutation
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 backdrop-blur-xl p-4"
      onClick={closeModal}
    >
      <motion.form
        onSubmit={saveUpdates}
        onClick={(e) => e.stopPropagation()}
        variants={MODAL_CARD_VARIANTS}
        initial="initial"
        animate="animate"
        exit="exit"
        className="w-full max-w-xl bg-surface-low rounded-[28px] border border-white/12 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <h2 className="font-display text-xl font-bold text-white">
            Edit Playlist
          </h2>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close edit playlist modal"
            className="w-9 h-9 rounded-full bg-surface-card hover:bg-surface-high text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="p-6 flex flex-col sm:flex-row gap-6">
          <div className="w-full sm:w-44 shrink-0">
            {isImageLoading ? (
              <div className="aspect-square w-full bg-surface-card rounded-[22px] border border-white/8 flex flex-col items-center justify-center">
                <div className="w-7 h-7 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mb-2" />
                <p className="text-xs text-zinc-400">
                  {Math.round(uploadProgress)}%
                </p>
              </div>
            ) : !playlistImage ? (
              <label className="aspect-square w-full bg-surface-card hover:bg-surface-high rounded-[22px] border-2 border-dashed border-white/[0.14] hover:border-teal-500/55 flex flex-col items-center justify-center cursor-pointer transition-colors">
                <span className="material-symbols-outlined text-3xl text-zinc-400 mb-1">
                  cloud_upload
                </span>
                <span className="text-xs text-zinc-400">Upload cover</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={uploadImage}
                  hidden
                />
              </label>
            ) : (
              <div className="relative aspect-square w-full rounded-xl overflow-hidden group border border-white/8">
                <img
                  src={playlistImage}
                  alt="Playlist cover"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <label className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer transition-colors">
                    <span className="material-symbols-outlined text-lg">
                      edit
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={uploadImage}
                      hidden
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteImageObject(playlistImage)}
                    className="p-2 rounded-full bg-red-500/80 hover:bg-red-500 text-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-lg">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Name
              </label>
              <input
                type="text"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                placeholder="Playlist name"
                className="w-full h-11 px-4 rounded-2xl bg-surface-card border border-white/9 text-white text-sm focus:border-teal-500/70 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description..."
                className="w-full p-3.5 rounded-2xl bg-surface-card border border-white/9 text-white text-sm resize-none focus:border-teal-500/70 outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 text-sm text-zinc-300">
                <span className="material-symbols-outlined text-teal-400 text-lg">
                  public
                </span>
                <span>Public Playlist</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPublic}
                onClick={() => setIsPublic((v) => !v)}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors ${
                  isPublic ? "bg-teal-500" : "bg-white/15"
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    isPublic ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-black/25 border-t border-white/6">
          <button
            type="button"
            onClick={closeModal}
            className="px-5 h-10 rounded-full text-sm font-semibold text-zinc-300 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={updateMutation.isPending || isImageLoading}
            className="px-6 h-10 rounded-full bg-teal-500 hover:bg-teal-400 text-black text-sm font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">check</span>
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </motion.form>
    </div>
  );
}
