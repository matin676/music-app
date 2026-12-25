import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import usePlayerStore from "@/stores/usePlayerStore";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import SEO from "@/modules/shared/SEO";
import ArtistLinks from "@/modules/catalog/ArtistLinks";
import {
  displayAlbum,
  displayArtist,
  getSongGenres,
} from "@/utils/displayUtils";
import { formatDuration, formatGenreLabel } from "@/utils/catalogValidation";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { useArtworkAmbience } from "@/utils/artworkAmbience";
import {
  EXPRESSIVE_SPRING,
  PILL_SPRING,
  TAP_SPRING,
} from "@/utils/motion";
import LyricsView from "./LyricsView";

const formatTime = (time) => {
  if (!time || !Number.isFinite(time)) return "0:00";
  const min = Math.floor(time / 60);
  const sec = Math.floor(time % 60);
  return `${min}:${sec < 10 ? "0" : ""}${sec}`;
};

const ExpandedPlayer = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("lyrics");
  const progressBarRef = useRef(null);

  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffling,
    repeatMode,
    queue,
    currentIndex,
    setPlaying,
    nextSong,
    prevSong,
    setSeekTime,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    setCurrentIndex,
    removeFromQueue,
  } = usePlayerStore();

  const { isSongLiked, toggleLikeSong, requestPlaylistPicker } =
    useLibraryActions();
  const { glowRgba } = useArtworkAmbience(currentSong?.imageURL);

  if (!currentSong) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-black text-white gap-4 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-surface-card border border-teal-500/30 flex items-center justify-center">
          <span className="material-symbols-outlined text-3xl text-teal-400">
            music_note
          </span>
        </div>
        <h2 className="font-display text-2xl font-extrabold">
          No track selected
        </h2>
        <p className="text-sm text-zinc-400 max-w-xs">
          Pick any track from Listen or Explore to enter cinema playback mode.
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="px-6 py-2.5 rounded-full bg-teal-500 text-black font-bold text-sm hover:bg-teal-400 transition-colors cursor-pointer"
        >
          Discover Music
        </button>
      </div>
    );
  }

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const isLiked = isSongLiked(currentSong._id);
  const upNext = queue?.slice(currentIndex + 1) || [];
  const creditsList = Array.isArray(currentSong.credits)
    ? currentSong.credits.filter(Boolean)
    : typeof currentSong.credits === "string" && currentSong.credits.trim()
      ? currentSong.credits.split(",").map((c) => c.trim()).filter(Boolean)
      : [];

  const handleProgressClick = (e) => {
    if (!progressBarRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, clickX / rect.width));
    setSeekTime(percent * duration);
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black flex flex-col overflow-hidden"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={EXPRESSIVE_SPRING}
    >
      <SEO
        title={currentSong.name}
        description={`Now playing ${currentSong.name} by ${displayArtist(currentSong)} on Apna Player.`}
        image={currentSong.imageURL}
      />

      {/* Dynamic dark-clamped AMOLED album-art ambience */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 28% 28%, ${glowRgba(0.28)} 0%, ${glowRgba(0.08)} 42%, rgba(0, 0, 0, 0.98) 78%, #000000 100%)`,
          }}
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSong.imageURL}
            className="w-full h-full bg-cover bg-center scale-125 blur-[110px] opacity-20"
            style={{
              backgroundImage: `url(${getOptimizedImageUrl(currentSong.imageURL, { width: 300 })})`,
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/75 to-black/35" />
      </div>

      <div className="relative z-10 flex flex-col h-full w-full max-w-6xl mx-auto">
        <header className="flex items-center justify-between px-4 py-4 md:px-10 md:py-6 shrink-0">
          <motion.button
            whileTap={{ scale: 0.92 }}
            transition={TAP_SPRING}
            type="button"
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-card/90 hover:bg-surface-high border border-white/9 transition-colors text-white cursor-pointer"
            aria-label="Minimize player"
          >
            <span className="material-symbols-outlined text-2xl">
              expand_more
            </span>
          </motion.button>

          <div className="flex flex-col items-center text-center min-w-0 px-4">
            <span className="text-[10.5px] font-bold tracking-[0.2em] uppercase text-teal-400">
              Now Playing
            </span>
            <span className="text-sm font-semibold text-zinc-200 max-w-64 truncate mt-0.5">
              {displayAlbum(currentSong.album, "Single Release")}
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.92 }}
            transition={TAP_SPRING}
            type="button"
            onClick={() => requestPlaylistPicker(currentSong)}
            aria-label="Add song to playlist"
            className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-card/90 hover:bg-surface-high border border-white/9 transition-colors text-white cursor-pointer"
            title="Add to playlist"
          >
            <span className="material-symbols-outlined text-xl">
              playlist_add
            </span>
          </motion.button>
        </header>

        <div className="flex-1 flex flex-col md:flex-row items-center md:items-stretch justify-center gap-6 md:gap-12 px-4 md:px-10 pb-4 min-h-0 overflow-hidden">
          {/* Artwork & Metadata */}
          <div className="flex flex-col items-center md:items-start justify-center w-full md:w-[44%] shrink-0 gap-5">
            <motion.div
              layoutId="activeArtworkFrame"
              animate={{ scale: isPlaying ? 1 : 0.96 }}
              transition={EXPRESSIVE_SPRING}
              className="w-[54vw] max-w-64 md:w-full md:max-w-88 aspect-square relative shadow-[0_24px_70px_rgba(0,0,0,0.92)] rounded-[28px] overflow-hidden border border-white/12 bg-surface-low"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentSong._id}
                  src={getOptimizedImageUrl(currentSong.imageURL, { width: 800 })}
                  alt={`${currentSong.name} cover artwork`}
                  initial={{ opacity: 0.4, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.4, scale: 0.98 }}
                  transition={{ duration: 0.25 }}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>
            </motion.div>

            <div className="w-full flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5 text-center md:text-left flex-1 min-w-0">
                <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white truncate">
                  {currentSong.name}
                </h1>
                <div className="text-sm md:text-lg text-zinc-300 font-medium truncate">
                  <ArtistLinks song={currentSong} />
                </div>
                {getSongGenres(currentSong).length > 0 && (
                  <div className="flex flex-wrap justify-center md:justify-start gap-1.5 mt-1">
                    {getSongGenres(currentSong)
                      .slice(0, 4)
                      .map((genre) => (
                        <button
                          key={genre}
                          type="button"
                          onClick={() => navigate(`/browse?genre=${encodeURIComponent(genre.toLowerCase())}`)}
                          className="text-[11px] font-semibold px-3 py-1 rounded-full bg-surface-card hover:bg-surface-high border border-white/10 hover:border-teal-500/35 text-zinc-300 hover:text-teal-300 transition-colors cursor-pointer"
                        >
                          {formatGenreLabel(genre)}
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <motion.button
                whileTap={{ scale: 0.88 }}
                transition={TAP_SPRING}
                type="button"
                onClick={() => toggleLikeSong(currentSong._id)}
                aria-label={
                  isLiked ? "Remove from liked songs" : "Add to liked songs"
                }
                aria-pressed={isLiked}
                className={`mt-1 w-11 h-11 rounded-full flex items-center justify-center transition-colors border shrink-0 cursor-pointer ${
                  isLiked
                    ? "text-teal-400 bg-teal-500/15 border-teal-500/35"
                    : "text-zinc-400 hover:text-white bg-surface-card hover:bg-surface-high border-white/8"
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${
                    isLiked ? "filled" : ""
                  }`}
                >
                  favorite
                </span>
              </motion.button>
            </div>
          </div>

          {/* AMOLED Lyrics / Queue / Credits Container */}
          <div className="flex flex-1 w-full flex-col min-h-0 bg-surface-low/92 rounded-[26px] border border-white/9 backdrop-blur-xl overflow-hidden max-h-[34vh] md:max-h-none">
            <div className="flex items-center gap-1.5 p-2.5 md:p-3 border-b border-white/8 shrink-0 bg-surface-low">
              {[
                { id: "lyrics", label: "Lyrics" },
                { id: "queue", label: `Queue (${upNext.length})` },
                { id: "credits", label: "Credits" },
              ].map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-4 py-2 rounded-full text-xs md:text-sm font-bold transition-colors cursor-pointer ${
                      selected
                        ? "text-black"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {selected && (
                      <motion.div
                        layoutId="expandedPlayerTabPill"
                        className="absolute inset-0 rounded-full bg-teal-500"
                        transition={PILL_SPRING}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
              <AnimatePresence mode="wait">
                {activeTab === "lyrics" && (
                  <LyricsView key="lyrics" song={currentSong} />
                )}

                {activeTab === "queue" && (
                  <motion.div
                    key="queue"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-1.5"
                  >
                    {upNext.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center text-zinc-500">
                        <span className="material-symbols-outlined text-4xl opacity-40 mb-2">
                          queue_music
                        </span>
                        <p className="text-sm font-medium text-zinc-300">
                          No upcoming tracks
                        </p>
                      </div>
                    ) : (
                      upNext.map((track, idx) => {
                        const actualIdx = currentIndex + 1 + idx;
                        return (
                          <div
                            key={`${track._id}-${actualIdx}`}
                            className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-surface-card border border-transparent hover:border-white/6 group transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setCurrentIndex(actualIdx);
                                setPlaying(true);
                              }}
                              className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                            >
                              <span className="w-5 text-xs font-mono text-zinc-500 text-center">
                                {idx + 1}
                              </span>
                              <img
                                src={getOptimizedImageUrl(track.imageURL, { width: 100 })}
                                alt={track.name}
                                className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/8"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-white truncate">
                                  {track.name}
                                </p>
                                <p className="text-xs text-zinc-400 truncate">
                                  {displayArtist(track)}
                                </p>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromQueue(actualIdx)}
                              aria-label={`Remove ${track.name} from queue`}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded-full text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                close
                              </span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </motion.div>
                )}

                {activeTab === "credits" && (
                  <motion.div
                    key="credits"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-5 text-sm"
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Performed By
                      </p>
                      <div className="text-zinc-100 font-semibold">
                        <ArtistLinks song={currentSong} />
                      </div>
                    </div>

                    {creditsList.length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                          Production &amp; Credits
                        </p>
                        <ul className="space-y-1.5">
                          {creditsList.map((credit, idx) => (
                            <li
                              key={idx}
                              className="text-zinc-200 bg-surface-card border border-white/8 rounded-2xl px-3.5 py-2.5"
                            >
                              {typeof credit === "object"
                                ? `${credit.role ? `${credit.role}: ` : ""}${credit.name || ""}`
                                : credit}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-surface-card border border-white/8">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                          Language
                        </p>
                        <p className="font-semibold text-white mt-0.5 capitalize">
                          {currentSong.language || "Unknown"}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-surface-card border border-white/8">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                          Duration
                        </p>
                        <p className="font-mono font-semibold text-white mt-0.5 tabular-nums">
                          {formatDuration(currentSong.duration || duration) || "--:--"}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-surface-card border border-white/8">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                          Total Streams
                        </p>
                        <p className="font-mono font-semibold text-white mt-0.5 tabular-nums">
                          {(currentSong.playCount || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-surface-card border border-white/8">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                          Album
                        </p>
                        <p className="font-semibold text-white mt-0.5 truncate">
                          {displayAlbum(currentSong.album, "Single")}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Bottom Scrubber & Controls */}
        <footer className="px-4 py-4 md:px-10 md:py-6 shrink-0 flex flex-col gap-3 max-w-4xl mx-auto w-full">
          <div className="flex flex-col gap-1.5">
            <div
              className="h-6 flex items-center cursor-pointer group"
              ref={progressBarRef}
              onClick={handleProgressClick}
              role="slider"
              tabIndex={0}
              aria-label="Seek track"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration || 0)}
              aria-valuenow={Math.round(currentTime || 0)}
              onKeyDown={(e) => {
                if (!duration) return;
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setSeekTime(Math.min(currentTime + 10, duration));
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setSeekTime(Math.max(currentTime - 10, 0));
                }
              }}
            >
              <div className="w-full h-1.5 bg-white/[0.14] rounded-full relative group-hover:h-2.5 transition-all">
                <div
                  className="h-full bg-teal-400 rounded-full"
                  style={{ width: `${progress}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-teal-300 opacity-0 group-hover:opacity-100 shadow-[0_0_12px_rgba(20,184,166,0.8)] transition-opacity pointer-events-none"
                  style={{
                    left: `${progress}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                />
              </div>
            </div>
            <div className="flex justify-between text-xs font-mono text-zinc-400 tabular-nums">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={toggleShuffle}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isShuffling
                  ? "text-teal-400 bg-teal-500/15 border border-teal-500/30"
                  : "text-zinc-400 hover:text-white hover:bg-surface-card"
              }`}
              aria-label="Toggle shuffle"
            >
              <span className="material-symbols-outlined text-xl">shuffle</span>
            </motion.button>

            <div className="flex items-center gap-6">
              <motion.button
                whileTap={{ scale: 0.9 }}
                transition={TAP_SPRING}
                type="button"
                onClick={prevSong}
                className="w-11 h-11 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-surface-card transition-colors cursor-pointer"
                aria-label="Previous song"
              >
                <span className="material-symbols-outlined text-3xl">
                  skip_previous
                </span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                transition={TAP_SPRING}
                type="button"
                onClick={() => setPlaying(!isPlaying)}
                className="w-15 h-15 md:w-16 md:h-16 rounded-full bg-teal-500 hover:bg-teal-400 text-black flex items-center justify-center shadow-[0_8px_32px_rgba(20,184,166,0.42)] cursor-pointer relative overflow-hidden"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={isPlaying ? "pause" : "play"}
                    initial={{ scale: 0.65, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.65, opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="material-symbols-outlined text-4xl filled"
                  >
                    {isPlaying ? "pause" : "play_arrow"}
                  </motion.span>
                </AnimatePresence>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.9 }}
                transition={TAP_SPRING}
                type="button"
                onClick={nextSong}
                className="w-11 h-11 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-surface-card transition-colors cursor-pointer"
                aria-label="Next song"
              >
                <span className="material-symbols-outlined text-3xl">
                  skip_next
                </span>
              </motion.button>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.9 }}
                transition={TAP_SPRING}
                type="button"
                onClick={toggleRepeat}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  repeatMode !== "off"
                    ? "text-teal-400 bg-teal-500/15 border border-teal-500/30"
                    : "text-zinc-400 hover:text-white hover:bg-surface-card"
                }`}
                aria-label={`Repeat mode ${repeatMode}`}
              >
                <span className="material-symbols-outlined text-xl">
                  {repeatMode === "one" ? "repeat_one" : "repeat"}
                </span>
              </motion.button>

              <div className="hidden md:flex items-center gap-2 w-28 ml-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  aria-label="Toggle mute"
                >
                  <span className="material-symbols-outlined text-xl">
                    {isMuted || volume === 0 ? "volume_off" : "volume_up"}
                  </span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  aria-label="Volume"
                  className="w-full accent-teal-400 h-1.5 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </footer>
      </div>
    </motion.div>
  );
};

export default ExpandedPlayer;
