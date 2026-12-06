import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useUpdateArtist } from "@/hooks/queries";
import MediaDropzone from "@/modules/shared/MediaUploader";
import { validateArtistForm } from "@/utils/catalogValidation";

const EditArtist = ({ data, close, refreshData }) => {
  const [isImageLoading, setIsImageLoading] = useState(false);

  const [artistName, setArtistName] = useState(data?.name || "");
  const [artistImage, setArtistImage] = useState(data?.imageURL || null);
  const [twitter, setTwitter] = useState(data?.twitter || "");
  const [instagram, setInstagram] = useState(data?.instagram || "");
  const [description, setDescription] = useState(data?.description || "");
  const [spotifyId, setSpotifyId] = useState(data?.spotifyId || "");
  const [verified, setVerified] = useState(Boolean(data?.verified));

  const updateArtistMutation = useUpdateArtist();

  const updateArtistData = async () => {
    const errorMsg = validateArtistForm({
      name: artistName,
      imageURL: artistImage,
      description,
    });
    if (errorMsg) {
      toast.error(errorMsg);
      return;
    }

    try {
      await updateArtistMutation.mutateAsync({
        id: data._id,
        data: {
          name: artistName.trim(),
          imageURL: artistImage,
          twitter: twitter.trim(),
          instagram: instagram.trim(),
          description: description.trim(),
          spotifyId: spotifyId.trim(),
          verified,
        },
      });
      refreshData?.();
      close();
    } catch (error) {
      toast.error(error?.message || "Failed to update artist");
    }
  };

  const isSaving = isImageLoading || updateArtistMutation.isPending;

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
        className="bg-[#12121a] w-full max-w-3xl h-[88vh] md:h-auto md:max-h-[88vh] rounded-t-3xl md:rounded-2xl flex flex-col shadow-2xl relative border border-white/[0.1] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 md:px-6 md:py-5 border-b border-white/[0.06] shrink-0">
          <p className="font-display text-lg md:text-xl font-bold text-white">
            Edit Artist
          </p>
          <button
            type="button"
            onClick={close}
            aria-label="Close edit artist modal"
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
              value={artistImage}
              initialUrl={data?.imageURL}
              onChange={setArtistImage}
              onLoadingChange={setIsImageLoading}
              label="Upload Artist Image"
              aspectClass="w-40 h-40"
              circular
            />
            <p className="text-xs text-zinc-400">
              Recommended: 1000x1000px JPG or PNG.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Artist Name <span className="text-amber-400">*</span>
            </label>
            <input
              type="text"
              maxLength={200}
              placeholder="e.g. The Midnight Echo"
              className="w-full px-4 py-3 rounded-xl text-sm md:text-base font-semibold text-white outline-none border border-white/[0.08] bg-[#0d0d14] placeholder:text-zinc-500 focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all"
              value={artistName}
              onChange={(e) => setArtistName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Bio / Description
            </label>
            <textarea
              rows="4"
              maxLength={2000}
              placeholder="Write a short biography about the artist..."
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                X (Twitter) Handle
              </label>
              <div className="w-full px-3.5 py-2.5 flex items-center rounded-xl border border-white/[0.08] bg-[#0d0d14] focus-within:border-amber-500/60 transition-colors">
                <span className="text-xs font-mono text-zinc-500 whitespace-nowrap mr-1.5">
                  x.com/
                </span>
                <input
                  type="text"
                  maxLength={300}
                  placeholder="username"
                  className="w-full text-sm font-medium text-white outline-none bg-transparent placeholder:text-zinc-500"
                  value={twitter}
                  onChange={(e) => setTwitter(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Instagram Username
              </label>
              <div className="w-full px-3.5 py-2.5 flex items-center rounded-xl border border-white/[0.08] bg-[#0d0d14] focus-within:border-amber-500/60 transition-colors">
                <span className="text-xs font-mono text-zinc-500 whitespace-nowrap mr-1.5">
                  instagram.com/
                </span>
                <input
                  type="text"
                  maxLength={300}
                  placeholder="username"
                  className="w-full text-sm font-medium text-white outline-none bg-transparent placeholder:text-zinc-500"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Spotify Artist ID
              </label>
              <input
                type="text"
                maxLength={200}
                placeholder="e.g. 4q3ewBCX7sLwd24euuV69X"
                className="w-full px-4 py-2.5 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm font-mono text-white placeholder:text-zinc-500 outline-none focus:border-amber-500/60 transition-all"
                value={spotifyId}
                onChange={(e) => setSpotifyId(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between bg-[#0d0d14] p-4 rounded-xl border border-white/[0.08]">
            <div className="flex flex-col">
              <span className="text-white text-sm font-semibold">
                Verified Artist
              </span>
              <span className="text-xs text-zinc-400">
                Display a verified badge on this artist&apos;s profile.
              </span>
            </div>
            <label className="flex items-center cursor-pointer relative">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
              />
              <div className="w-12 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500" />
            </label>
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
            onClick={updateArtistData}
            className="px-6 py-2 rounded-full text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-amber-500/20 text-sm font-bold transition-all"
          >
            {isSaving ? "Updating..." : "Save Changes"}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};

export default EditArtist;
