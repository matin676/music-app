import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { songsApi } from "@/services/api";
import { useArtists, useAlbums } from "@/hooks/queries";
import toast from "react-hot-toast";
import { MOODS } from "@/constants/musicData";
import MediaDropzone from "@/modules/shared/MediaUploader";
import {
  MultiArtistSelector,
  MultiGenreSelector,
} from "@/modules/catalog/CatalogMultiSelectors";
import {
  LANGUAGE_OPTIONS,
  formatDuration,
  normalizeGenresList,
  normalizeStringArray,
  validateSongForm,
} from "@/utils/catalogValidation";

const steps = [
  { id: 1, title: "Details", icon: "edit_document" },
  { id: 2, title: "Audio", icon: "audio_file" },
  { id: 3, title: "Visuals", icon: "image" },
];

const SongUploadForm = ({ onComplete }) => {
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "",
    album: "",
    language: "",
    lyrics: "",
    credits: "",
  });
  const [selectedArtistIds, setSelectedArtistIds] = useState([]);
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [selectedMoods, setSelectedMoods] = useState([]);
  const [isPublic, setIsPublic] = useState(true);

  const [audioURL, setAudioURL] = useState(null);
  const [imageURL, setImageURL] = useState(null);
  const [audioDuration, setAudioDuration] = useState(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isFileUploading, setIsFileUploading] = useState(false);

  const { data: artists = [] } = useArtists();
  const { data: albums = [] } = useAlbums();

  const handleInputChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    const normalizedGenres = normalizeGenresList(selectedGenres);
    const errorMsg = validateSongForm({
      name: formData.name,
      imageURL,
      songURL: audioURL,
      artists: selectedArtistIds,
      genres: normalizedGenres,
    });
    if (errorMsg) {
      toast.error(errorMsg);
      return;
    }

    setIsUploading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        imageURL,
        songURL: audioURL,
        album: formData.album || null,
        artists: selectedArtistIds,
        language: formData.language || "Unknown",
        genres: normalizedGenres,
        mood: selectedMoods,
        isPublic,
        lyrics: formData.lyrics.trim(),
        credits: normalizeStringArray(formData.credits),
        ...(audioDuration !== null &&
          Number.isFinite(Number(audioDuration)) && {
            duration: Math.round(Number(audioDuration)),
          }),
      };

      await songsApi.create(payload);
      queryClient.invalidateQueries({ queryKey: ["songs"] });
      queryClient.invalidateQueries({ queryKey: ["artists"] });
      toast.success("Song saved successfully!");

      setFormData({
        name: "",
        album: "",
        language: "",
        lyrics: "",
        credits: "",
      });
      setSelectedArtistIds([]);
      setSelectedGenres([]);
      setSelectedMoods([]);
      setIsPublic(true);
      setAudioURL(null);
      setImageURL(null);
      setAudioDuration(null);
      setCurrentStep(1);

      onComplete?.();
    } catch (error) {
      toast.error(error?.message || "Failed to save song");
    } finally {
      setIsUploading(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return Boolean(
          formData.name.trim() &&
            selectedArtistIds.length > 0 &&
            normalizeGenresList(selectedGenres).length > 0,
        );
      case 2:
        return audioURL !== null && !isFileUploading;
      case 3:
        return imageURL !== null && !isFileUploading && !isUploading;
      default:
        return false;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-8 p-5 sm:p-8 bg-[#13131b] rounded-3xl border border-white/[0.08] shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-[110px] pointer-events-none -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/8 rounded-full blur-[90px] pointer-events-none translate-y-1/2 -translate-x-1/2" />

      {/* Header & Stepper */}
      <div className="relative z-10 flex flex-col gap-7">
        <div className="text-center">
          <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-400 font-bold">
            Studio Uploader
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
            Upload New Track
          </h2>
          <p className="text-zinc-400 text-sm mt-1">
            Support multiple collaborating artists and genres
          </p>
        </div>

        <div className="flex items-center justify-between max-w-lg mx-auto w-full relative">
          <div className="absolute top-6 left-0 w-full h-1 bg-white/[0.08] -translate-y-1/2 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-amber-500 to-amber-300"
              initial={{ width: "0%" }}
              animate={{
                width: `${((currentStep - 1) / (steps.length - 1)) * 100}%`,
              }}
              transition={{ duration: 0.45, ease: "easeInOut" }}
            />
          </div>

          {steps.map((step) => (
            <div
              key={step.id}
              className="relative z-10 flex flex-col items-center gap-2.5 bg-[#13131b] px-2.5"
            >
              <motion.div
                initial={false}
                animate={{
                  borderColor:
                    currentStep >= step.id
                      ? currentStep === step.id
                        ? "#f59e0b"
                        : "#10b981"
                      : "rgba(255,255,255,0.12)",
                  backgroundColor:
                    currentStep >= step.id
                      ? currentStep === step.id
                        ? "rgba(245,158,11,0.15)"
                        : "#10b981"
                      : "#191924",
                  color:
                    currentStep >= step.id
                      ? currentStep === step.id
                        ? "#fbbf24"
                        : "#09090d"
                      : "#71717a",
                  scale: currentStep === step.id ? 1.08 : 1,
                }}
                className="w-12 h-12 rounded-full border-2 flex items-center justify-center text-xl shadow-lg transition-all duration-300"
              >
                <span className="material-symbols-outlined">
                  {currentStep > step.id ? "check" : step.icon}
                </span>
              </motion.div>
              <span
                className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                  currentStep >= step.id ? "text-white" : "text-zinc-500"
                }`}
              >
                {step.title}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Form Content Area */}
      <div className="relative z-10 min-h-[400px]">
        <AnimatePresence mode="wait" custom={currentStep}>
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col gap-6"
            >
              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                  Song Title *
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={formData.name}
                  onChange={handleInputChange("name")}
                  placeholder="e.g. Blinding Lights"
                  className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all"
                  autoFocus
                />
              </div>

              <MultiArtistSelector
                allArtists={artists}
                selectedIds={selectedArtistIds}
                onChange={setSelectedArtistIds}
              />

              <MultiGenreSelector
                selectedGenres={selectedGenres}
                onChange={setSelectedGenres}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                    Album
                  </label>
                  <div className="relative">
                    <select
                      value={formData.album}
                      onChange={handleInputChange("album")}
                      className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white appearance-none focus:outline-none focus:border-amber-500/60 transition-all"
                    >
                      <option value="" className="bg-[#161621]">
                        Single / No Album
                      </option>
                      {albums.map((album) => (
                        <option
                          key={album._id}
                          value={album._id}
                          className="bg-[#161621]"
                        >
                          {album.name}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
                      expand_more
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                    Language
                  </label>
                  <div className="relative">
                    <select
                      value={formData.language}
                      onChange={handleInputChange("language")}
                      className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white appearance-none focus:outline-none focus:border-amber-500/60 transition-all"
                    >
                      <option value="" className="bg-[#161621]">
                        Select Language
                      </option>
                      {LANGUAGE_OPTIONS.map((lang) => (
                        <option
                          key={lang.value}
                          value={lang.value}
                          className="bg-[#161621]"
                        >
                          {lang.label}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
                      expand_more
                    </span>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                    Credits (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.credits}
                    onChange={handleInputChange("credits")}
                    placeholder="e.g. Producer Name, Mixing Engineer"
                    className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                    Mood Tags
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {MOODS.map((mood) => {
                      const isSelected = selectedMoods.includes(mood.id);
                      return (
                        <button
                          key={mood.id}
                          type="button"
                          onClick={() =>
                            setSelectedMoods((prev) =>
                              isSelected
                                ? prev.filter((m) => m !== mood.id)
                                : [...prev, mood.id],
                            )
                          }
                          className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 border ${
                            isSelected
                              ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-sm"
                              : "bg-[#0d0d14] text-zinc-300 border-white/[0.08] hover:border-white/25 hover:text-white"
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">
                            {mood.icon}
                          </span>
                          <span>{mood.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                    Lyrics
                  </label>
                  <textarea
                    rows={3}
                    maxLength={20000}
                    value={formData.lyrics}
                    onChange={handleInputChange("lyrics")}
                    placeholder="Optional song lyrics..."
                    className="w-full bg-[#0d0d14] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all resize-y"
                  />
                </div>

                <div className="md:col-span-2 flex items-center gap-3">
                  <input
                    id="upload-song-public"
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-amber-500 rounded"
                  />
                  <label
                    htmlFor="upload-song-public"
                    className="text-sm font-semibold text-zinc-200 cursor-pointer"
                  >
                    Make song public immediately
                  </label>
                </div>
              </div>
            </motion.div>
          )}

          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center justify-center py-6 gap-4"
            >
              <MediaDropzone
                mediaType="audio"
                value={audioURL}
                onChange={setAudioURL}
                onDurationDetected={setAudioDuration}
                onLoadingChange={setIsFileUploading}
                label="Upload Audio File"
                hint="MP3, WAV, FLAC accepted (Max 50MB)"
                aspectClass="w-full max-w-lg h-64"
              />
              {formatDuration(audioDuration) && (
                <p className="text-sm font-mono text-emerald-400 font-semibold">
                  Detected duration: {formatDuration(audioDuration)}
                </p>
              )}
            </motion.div>
          )}

          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center justify-center py-4"
            >
              <MediaDropzone
                mediaType="image"
                value={imageURL}
                onChange={setImageURL}
                onLoadingChange={setIsFileUploading}
                label="Upload Cover Art"
                hint="1000x1000px Recommended"
                aspectClass="w-64 h-64"
              />

              {imageURL && (
                <div className="mt-7 p-4 bg-amber-500/10 border border-amber-500/25 rounded-2xl max-w-md w-full text-center">
                  <p className="text-amber-300 text-sm font-bold">
                    Ready to Publish
                  </p>
                  <p className="text-zinc-400 text-xs mt-1">
                    Cover artwork &amp; audio track attached. Hit Publish Track below.
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation Footer */}
      <div className="relative z-10 flex items-center justify-between pt-6 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={handleBack}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
            currentStep > 1
              ? "text-zinc-300 hover:text-white bg-white/[0.05] hover:bg-white/[0.1]"
              : "text-zinc-700 cursor-not-allowed opacity-0"
          }`}
          disabled={currentStep === 1 || isFileUploading || isUploading}
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={!canProceed()}
          className="group flex items-center gap-2 px-7 py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <>
              <div className="w-4 h-4 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
              <span>Saving...</span>
            </>
          ) : currentStep === 3 ? (
            <>
              <span>Publish Track</span>
              <span className="material-symbols-outlined text-[18px]">
                rocket_launch
              </span>
            </>
          ) : (
            <>
              <span>Continue</span>
              <span className="material-symbols-outlined text-[18px] group-hover:translate-x-0.5 transition-transform">
                arrow_forward
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default SongUploadForm;
