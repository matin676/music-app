import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useCreateArtist } from "@/hooks/queries";
import MediaDropzone from "@/modules/shared/MediaUploader";
import { validateArtistForm } from "@/utils/catalogValidation";

const DashboardNewArtist = () => {
  const [artistName, setArtistName] = useState("");
  const [artistImage, setArtistImage] = useState(null);
  const [twitter, setTwitter] = useState("");
  const [instagram, setInstagram] = useState("");
  const [description, setDescription] = useState("");
  const [spotifyId, setSpotifyId] = useState("");
  const [verified, setVerified] = useState(false);
  const [isImageLoading, setIsImageLoading] = useState(false);

  const navigate = useNavigate();
  const createArtistMutation = useCreateArtist();

  const saveArtist = async () => {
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
      await createArtistMutation.mutateAsync({
        name: artistName.trim(),
        imageURL: artistImage,
        twitter: twitter.trim(),
        instagram: instagram.trim(),
        description: description.trim(),
        spotifyId: spotifyId.trim(),
        verified,
      });
      navigate("/admin/artists");
    } catch (error) {
      toast.error(error?.message || "Failed to create artist");
    }
  };

  const isSaving = isImageLoading || createArtistMutation.isPending;

  return (
    <div className="w-full flex flex-col max-w-6xl mx-auto text-white pb-12">
      <button
        type="button"
        onClick={() => navigate("/admin/artists")}
        className="mb-5 self-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        Back to Artists
      </button>

      <header className="w-full mb-8">
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-400 font-bold">
          Catalog Creator
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-1">
          Add New Artist
        </h1>
        <p className="text-zinc-400 text-sm sm:text-base mt-1">
          Create an artist profile with artwork, bio, and verification status.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        {/* Left Column: Avatar */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="sticky top-8 flex flex-col items-center w-full bg-[#13131b] border border-white/[0.08] rounded-2xl p-6">
            <div className="mb-3">
              <MediaDropzone
                mediaType="image"
                value={artistImage}
                onChange={setArtistImage}
                onLoadingChange={setIsImageLoading}
                label="Upload Artist Image"
                aspectClass="w-56 h-56 md:w-64 md:h-64"
                circular
              />
            </div>
            <p className="text-zinc-400 text-xs mt-2 text-center">
              Recommended: 1000x1000px JPG or PNG. Max 5MB.
            </p>
          </div>
        </div>

        {/* Right Column: Form Data */}
        <div className="lg:col-span-8">
          <div className="flex flex-col gap-7 bg-[#13131b] p-6 md:p-8 rounded-2xl border border-white/[0.08] shadow-xl">
            <div className="space-y-5">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-400">
                  person
                </span>
                Artist Information
              </h3>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Artist Name <span className="text-amber-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g. The Midnight Echo"
                  className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm sm:text-base font-semibold text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all"
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Bio / Description
                </label>
                <textarea
                  rows="5"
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
            </div>

            <hr className="border-white/[0.06]" />

            <div className="space-y-5">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-400">
                  share
                </span>
                Social Connections
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative group">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
                    <span className="material-symbols-outlined text-[19px]">
                      link
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={300}
                    placeholder="X (Twitter) Handle"
                    className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all"
                    value={twitter}
                    onChange={(e) => setTwitter(e.target.value)}
                  />
                </div>

                <div className="relative group">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
                    <span className="material-symbols-outlined text-[19px]">
                      photo_camera
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={300}
                    placeholder="Instagram Username"
                    className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                  />
                </div>

                <div className="relative group md:col-span-2">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
                    <span className="material-symbols-outlined text-[19px]">
                      library_music
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder="Spotify Artist ID"
                    className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl pl-11 pr-4 py-3 text-sm font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all"
                    value={spotifyId}
                    onChange={(e) => setSpotifyId(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <hr className="border-white/[0.06]" />

            <div className="space-y-4">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-400">
                  verified
                </span>
                Status &amp; Verification
              </h3>

              <div className="flex items-center justify-between bg-[#0d0d14] p-4 rounded-xl border border-white/[0.08]">
                <div className="flex flex-col">
                  <span className="text-white text-sm font-semibold">
                    Verified Artist
                  </span>
                  <span className="text-xs text-zinc-400">
                    Display a verified checkmark badge on this artist&apos;s profile.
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

            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                className="w-full sm:w-auto px-6 py-2.5 rounded-full text-zinc-400 text-sm font-semibold hover:text-white hover:bg-white/[0.06] transition-colors"
                onClick={() => navigate("/admin/artists")}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 px-7 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-amber-500/20 transition-all"
                onClick={saveArtist}
              >
                <span className="material-symbols-outlined text-[19px]">save</span>
                {isSaving ? "Saving..." : "Save Artist"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardNewArtist;
