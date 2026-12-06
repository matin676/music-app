import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useArtists, useAlbums } from "@/hooks/queries";
import { useUpdateSong } from "@/hooks/queries";
import MediaDropzone from "@/modules/shared/MediaUploader";
import {
  MultiArtistSelector,
  MultiGenreSelector,
} from "@/modules/catalog/CatalogMultiSelectors";
import { MOODS } from "@/constants/musicData";
import {
  LANGUAGE_OPTIONS,
  formatDuration,
  normalizeGenresList,
  normalizeStringArray,
  validateSongForm,
} from "@/utils/catalogValidation";

const resolveInitialArtistIds = (data, allArtists) => {
  const ids = [];
  const seen = new Set();
  const addId = (id) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    ids.push(id);
  };

  if (Array.isArray(data?.artists)) {
    for (const a of data.artists) {
      const id = typeof a === "object" && a !== null ? a._id : a;
      if (id) addId(String(id));
    }
  }
  if (ids.length === 0 && data?.artistId) {
    addId(String(data.artistId));
  }
  if (ids.length === 0 && allArtists.length > 0) {
    const names = normalizeStringArray(data?.artist);
    for (const name of names) {
      const match = allArtists.find(
        (a) => a.name.toLowerCase() === name.toLowerCase(),
      );
      if (match?._id) addId(match._id);
    }
  }
  return ids;
};

const EditSong = ({ data, close, refreshData }) => {
  const { data: allArtists = [] } = useArtists();
  const { data: allAlbums = [] } = useAlbums();
  const updateSongMutation = useUpdateSong();

  const [isImageLoading, setIsImageLoading] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);

  const [songName, setSongName] = useState(data?.name || "");
  const [songImageUrl, setSongImageUrl] = useState(data?.imageURL || null);
  const [audioAsset, setAudioAsset] = useState(data?.songURL || null);

  const initialAlbumValue = useMemo(() => {
    if (!data?.album) return "";
    if (typeof data.album === "object" && data.album._id) {
      return data.album._id;
    }
    const matched = allAlbums.find(
      (al) => al._id === data.album || al.name === data.album,
    );
    return matched?._id || "";
  }, [data?.album, allAlbums]);

  const [selectedAlbumId, setSelectedAlbumId] = useState(initialAlbumValue);
  const [artistIdsOverride, setArtistIdsOverride] = useState(null);
  const selectedArtistIds = useMemo(
    () =>
      artistIdsOverride !== null
        ? artistIdsOverride
        : resolveInitialArtistIds(data, allArtists),
    [artistIdsOverride, data, allArtists],
  );

  const [selectedGenres, setSelectedGenres] = useState(() =>
    normalizeGenresList(
      Array.isArray(data?.genres) && data.genres.length > 0
        ? data.genres
        : data?.category,
    ),
  );

  const [language, setLanguage] = useState(() => {
    const raw = data?.language ? String(data.language).trim() : "";
    const matched = LANGUAGE_OPTIONS.find(
      (l) =>
        l.value.toLowerCase() === raw.toLowerCase() ||
        l.label.toLowerCase() === raw.toLowerCase(),
    );
    return matched ? matched.value : raw.toLowerCase();
  });

  const [duration, setDuration] = useState(
    typeof data?.duration === "number" && data.duration > 0
      ? data.duration
      : null,
  );
  const [isPublic, setIsPublic] = useState(
    data?.isPublic !== undefined ? data.isPublic : true,
  );
  const [selectedMoods, setSelectedMoods] = useState(
    Array.isArray(data?.mood) ? data.mood : [],
  );
  const [lyrics, setLyrics] = useState(data?.lyrics || "");
  const [creditsInput, setCreditsInput] = useState(
    Array.isArray(data?.credits) ? data.credits.join(", ") : data?.credits || "",
  );

  const updateSongData = async () => {
    const normalizedGenres = normalizeGenresList(selectedGenres);
    const errorMsg = validateSongForm({
      name: songName,
      imageURL: songImageUrl,
      songURL: audioAsset,
      artists: selectedArtistIds,
      genres: normalizedGenres,
    });
    if (errorMsg) {
      toast.error(errorMsg);
      return;
    }

    const updatedData = {
      name: songName.trim(),
      imageURL: songImageUrl,
      songURL: audioAsset,
      artists: selectedArtistIds,
      album: selectedAlbumId || null,
      language: language || "Unknown",
      genres: normalizedGenres,
      isPublic,
      mood: selectedMoods,
      lyrics: lyrics.trim(),
      credits: normalizeStringArray(creditsInput),
      ...(duration !== null &&
        duration !== "" &&
        Number.isFinite(Number(duration)) && {
          duration: Math.round(Number(duration)),
        }),
    };

    try {
      await updateSongMutation.mutateAsync({
        id: data._id,
        data: updatedData,
      });
      refreshData?.();
      close();
    } catch {
      // Mutation hook handles error toast
    }
  };

  const isSaving =
    isImageLoading || isAudioLoading || updateSongMutation.isPending;

  return (
    <div
      className="fixed inset-0 z-5000 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-md p-0 md:p-4 overflow-hidden"
      onClick={close}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#12121a] w-full max-w-3xl h-[90vh] md:h-auto md:max-h-[90vh] rounded-t-3xl md:rounded-2xl flex flex-col shadow-2xl relative overflow-hidden border border-white/[0.1]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 md:px-6 md:py-5 border-b border-white/[0.06] shrink-0">
          <div>
            <p className="font-display text-lg md:text-xl font-bold text-white">
              Edit Track
            </p>
            {formatDuration(duration) && (
              <p className="text-xs font-mono text-zinc-400 mt-0.5">
                Duration: {formatDuration(duration)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close edit song modal"
            className="w-9 h-9 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 md:p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Song Title *
            </label>
            <input
              type="text"
              maxLength={200}
              placeholder="Song Name"
              className="w-full px-4 py-3 rounded-xl text-sm md:text-base font-semibold text-white outline-none border border-white/[0.08] bg-[#0d0d14] placeholder:text-zinc-500 focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all"
              value={songName}
              onChange={(e) => setSongName(e.target.value)}
            />
          </div>

          <MultiArtistSelector
            allArtists={allArtists}
            selectedIds={selectedArtistIds}
            onChange={setArtistIdsOverride}
          />

          <MultiGenreSelector
            selectedGenres={selectedGenres}
            onChange={setSelectedGenres}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Album
              </label>
              <select
                value={selectedAlbumId}
                onChange={(e) => setSelectedAlbumId(e.target.value)}
                aria-label="Select Album"
                className="w-full px-4 py-3 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm text-white outline-none focus:border-amber-500/60"
              >
                <option value="" className="bg-[#12121a]">
                  Single / No Album
                </option>
                {allAlbums.map((album) => (
                  <option
                    key={album._id}
                    value={album._id}
                    className="bg-[#12121a]"
                  >
                    {album.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Select Language"
                className="w-full px-4 py-3 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm text-white outline-none focus:border-amber-500/60"
              >
                <option value="" className="bg-[#12121a]">
                  Select Language
                </option>
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option
                    key={lang.value}
                    value={lang.value}
                    className="bg-[#12121a]"
                  >
                    {lang.label}
                  </option>
                ))}
                {language &&
                  !LANGUAGE_OPTIONS.some((l) => l.value === language) && (
                    <option value={language} className="bg-[#12121a]">
                      {language}
                    </option>
                  )}
              </select>
            </div>
          </div>

          {/* Mood Tags */}
          <div className="w-full">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
              Mood Tags
            </p>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((mood) => {
                const isSelected = selectedMoods.includes(mood.id);
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => {
                      setSelectedMoods((prev) =>
                        isSelected
                          ? prev.filter((m) => m !== mood.id)
                          : [...prev, mood.id],
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-all flex items-center gap-1.5 border ${
                      isSelected
                        ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-sm"
                        : "bg-[#0d0d14] text-zinc-300 border-white/[0.08] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">
                      {mood.icon}
                    </span>
                    <span className="capitalize">{mood.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Media Dropzones */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Cover Artwork *
              </span>
              <MediaDropzone
                mediaType="image"
                value={songImageUrl}
                initialUrl={data?.imageURL}
                onChange={setSongImageUrl}
                onLoadingChange={setIsImageLoading}
                label="Upload Cover Art"
                hint="1000x1000px recommended"
                aspectClass="w-full h-48 md:h-56"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Audio Track *
              </span>
              <MediaDropzone
                mediaType="audio"
                value={audioAsset}
                initialUrl={data?.songURL}
                onChange={setAudioAsset}
                onDurationDetected={(secs) => {
                  if (secs) setDuration(secs);
                }}
                onLoadingChange={setIsAudioLoading}
                label="Upload Audio File"
                hint="MP3, WAV, FLAC accepted"
                aspectClass="w-full h-48 md:h-56"
              />
            </div>
          </div>

          {/* Credits & Duration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 flex flex-col gap-1.5">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Credits (comma-separated)
              </label>
              <input
                type="text"
                placeholder="e.g. Producer Name, Mixing Engineer"
                className="w-full px-4 py-2.5 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm text-white placeholder:text-zinc-500 outline-none focus:border-amber-500/60 transition-all"
                value={creditsInput}
                onChange={(e) => setCreditsInput(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Duration (seconds)
              </label>
              <input
                type="number"
                min={0}
                max={86400}
                placeholder="Auto-detected"
                className="w-full px-4 py-2.5 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm font-mono text-white placeholder:text-zinc-500 outline-none focus:border-amber-500/60 transition-all"
                value={duration ?? ""}
                onChange={(e) =>
                  setDuration(e.target.value === "" ? null : Number(e.target.value))
                }
              />
            </div>
          </div>

          {/* Lyrics */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Lyrics
            </label>
            <textarea
              rows={3}
              maxLength={20000}
              placeholder="Optional song lyrics..."
              className="w-full px-4 py-3 rounded-xl border border-white/[0.08] bg-[#0d0d14] text-sm text-white placeholder:text-zinc-500 outline-none focus:border-amber-500/60 transition-all resize-y"
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 md:px-6 border-t border-white/[0.06] bg-[#0d0d14]/80 shrink-0 flex items-center justify-between gap-4">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={() => setIsPublic(!isPublic)}
              className="w-4 h-4 cursor-pointer accent-amber-500 rounded"
            />
            <span className="text-sm font-semibold text-zinc-200">
              Public visibility
            </span>
          </label>

          <div className="flex items-center gap-2.5">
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
              className="px-6 py-2 rounded-full text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-amber-500/20 text-sm font-bold transition-all"
              onClick={updateSongData}
            >
              {isSaving ? "Updating..." : "Save Changes"}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default EditSong;
