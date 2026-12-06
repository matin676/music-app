import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useArtists, useUpdateAlbum } from "@/hooks/queries";
import MediaDropzone from "@/modules/shared/MediaUploader";
import { validateAlbumForm } from "@/utils/catalogValidation";

const EditAlbum = ({ data, close, refreshData }) => {
  const [isImageLoading, setIsImageLoading] = useState(false);

  const [albumName, setAlbumName] = useState(data?.name || "");
  const [albumImage, setAlbumImage] = useState(data?.imageURL || null);
  const [artistName, setArtistName] = useState(
    typeof data?.artist === "object" ? data?.artist?.name || "" : data?.artist || "",
  );
  const [releaseYear, setReleaseYear] = useState(
    data?.releaseYear !== undefined && data?.releaseYear !== null
      ? String(data.releaseYear)
      : "",
  );
  const [description, setDescription] = useState(data?.description || "");

  const { data: artists = [] } = useArtists();
  const updateAlbumMutation = useUpdateAlbum();

  const updateAlbumData = async () => {
    const errorMsg = validateAlbumForm({
      name: albumName,
      imageURL: albumImage,
      releaseYear,
      description,
    });
    if (errorMsg) {
      toast.error(errorMsg);
      return;
    }

    const trimmedArtist = artistName.trim();
    const matchedArtist = artists.find(
      (a) => a.name.toLowerCase() === trimmedArtist.toLowerCase(),
    );

    const updatedData = {
      name: albumName.trim(),
      imageURL: albumImage,
      artist: trimmedArtist,
      artistId: matchedArtist?._id || null,
      description: description.trim(),
      releaseYear: releaseYear === "" ? null : Number(releaseYear),
    };

    try {
      await updateAlbumMutation.mutateAsync({
        id: data._id,
        data: updatedData,
      });
      refreshData?.();
      close();
    } catch (error) {
      toast.error(error?.message || "Failed to update album");
    }
  };

  const isSaving = isImageLoading || updateAlbumMutation.isPending;

  return (
    <div
      className="fixed inset-0 z-5000 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-md p-0 md:p-4"
      onClick={close}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#12121a] w-full max-w-2xl h-[85vh] md:h-auto md:max-h-[88vh] rounded-t-3xl md:rounded-2xl flex flex-col shadow-2xl relative border border-white/[0.1] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 md:px-6 md:py-5 border-b border-white/[0.06] shrink-0">
          <p className="font-display text-lg md:text-xl font-bold text-white">
            Edit Album
          </p>
          <button
            type="button"
            onClick={close}
            aria-label="Close edit album modal"
            className="w-9 h-9 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 md:p-6 space-y-5">
          <div className="flex flex-col items-center gap-2">
            <MediaDropzone
              mediaType="image"
              value={albumImage}
              initialUrl={data?.imageURL}
              onChange={setAlbumImage}
              onLoadingChange={setIsImageLoading}
              label="Upload Album Cover"
              aspectClass="w-44 h-44"
            />
            <p className="text-xs text-zinc-400">
              Recommended: 1000x1000px JPG or PNG.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Album Name <span className="text-amber-400">*</span>
            </label>
            <input
              type="text"
              maxLength={200}
              placeholder="e.g. Dark Side of the Moon"
              className="w-full px-4 py-3 rounded-xl text-sm md:text-base font-semibold text-white outline-none border border-white/[0.08] bg-[#0d0d14] placeholder:text-zinc-500 focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all"
              value={albumName}
              onChange={(e) => setAlbumName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Primary Artist
              </label>
              <input
                type="text"
                list="edit-album-artists"
                maxLength={200}
                placeholder="Select or type artist name"
                className="w-full px-4 py-3 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm font-medium text-white placeholder:text-zinc-500 outline-none focus:border-amber-500/60 transition-all"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
              />
              <datalist id="edit-album-artists">
                {artists.map((artist) => (
                  <option key={artist._id} value={artist.name} />
                ))}
              </datalist>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Release Year
              </label>
              <input
                type="number"
                min={1900}
                max={2100}
                placeholder="e.g. 2024"
                className="w-full px-4 py-3 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm font-mono text-white placeholder:text-zinc-500 outline-none focus:border-amber-500/60 transition-all"
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Description / Notes
            </label>
            <textarea
              rows="3"
              maxLength={2000}
              placeholder="Write notes or background about this album..."
              className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex justify-end">
              <span className="text-[11px] font-mono text-zinc-500">
                {description.length}/2000
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 md:px-6 border-t border-white/[0.06] bg-[#0d0d14]/80 shrink-0 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={close}
            disabled={isSaving}
            className="px-5 py-2 rounded-full text-sm font-semibold text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            Cancel
          </button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={isSaving}
            onClick={updateAlbumData}
            className="px-6 py-2 rounded-full text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-amber-500/20 text-sm font-bold transition-all"
          >
            {isSaving ? "Updating..." : "Save Changes"}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};

export default EditAlbum;
