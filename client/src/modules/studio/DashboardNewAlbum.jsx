import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useArtists, useCreateAlbum } from "@/hooks/queries";
import MediaDropzone from "@/modules/shared/MediaUploader";
import { validateAlbumForm } from "@/utils/catalogValidation";

const DashboardNewAlbum = () => {
  const [albumName, setAlbumName] = useState("");
  const [albumImage, setAlbumImage] = useState(null);
  const [artistName, setArtistName] = useState("");
  const [releaseYear, setReleaseYear] = useState("");
  const [description, setDescription] = useState("");
  const [isImageLoading, setIsImageLoading] = useState(false);

  const navigate = useNavigate();
  const { data: artists = [] } = useArtists();
  const createAlbumMutation = useCreateAlbum();

  const saveAlbum = async () => {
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

    const matchedArtist = artists.find(
      (a) => a.name.toLowerCase() === artistName.trim().toLowerCase(),
    );

    const albumData = {
      name: albumName.trim(),
      imageURL: albumImage,
      artist: artistName.trim(),
      ...(matchedArtist?._id && { artistId: matchedArtist._id }),
      description: description.trim(),
      ...(releaseYear !== "" && { releaseYear: Number(releaseYear) }),
    };

    try {
      await createAlbumMutation.mutateAsync(albumData);
      navigate("/admin/albums");
    } catch (error) {
      toast.error(error?.message || "Failed to create album");
    }
  };

  const isSaving = isImageLoading || createAlbumMutation.isPending;

  return (
    <div className="w-full flex flex-col max-w-6xl mx-auto text-white pb-12">
      <button
        type="button"
        onClick={() => navigate("/admin/albums")}
        className="mb-5 self-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        Back to Albums
      </button>

      <header className="w-full mb-8">
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-400 font-bold">
          Catalog Creator
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-1">
          Add New Album
        </h1>
        <p className="text-zinc-400 text-sm sm:text-base mt-1">
          Create an album release and link its primary artist.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        {/* Left Column: Cover Image */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="sticky top-8 flex flex-col items-center w-full bg-[#13131b] border border-white/[0.08] rounded-2xl p-6">
            <div className="mb-3">
              <MediaDropzone
                mediaType="image"
                value={albumImage}
                onChange={setAlbumImage}
                onLoadingChange={setIsImageLoading}
                label="Upload Album Cover"
                aspectClass="w-56 h-56 md:w-64 md:h-64"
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
                  album
                </span>
                Album Information
              </h3>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Album Name <span className="text-amber-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g. Dark Side of the Moon"
                  className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm sm:text-base font-semibold text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all"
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
                    list="new-album-artists"
                    maxLength={200}
                    placeholder="Select or type artist name"
                    className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all"
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                  />
                  <datalist id="new-album-artists">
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
                    className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all"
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
                  rows="4"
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

            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-2.5 rounded-full text-zinc-400 text-sm font-semibold hover:text-white hover:bg-white/[0.06] transition-colors"
                onClick={() => navigate("/admin/albums")}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 px-7 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-amber-500/20 transition-all"
                onClick={saveAlbum}
              >
                <span className="material-symbols-outlined text-[19px]">save</span>
                {isSaving ? "Saving..." : "Save Album"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardNewAlbum;
