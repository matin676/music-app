import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import usePlayerStore from "@/stores/usePlayerStore";
import useUIStore from "@/stores/useUIStore";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import { displayArtist } from "@/utils/displayUtils";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { useArtworkAmbience } from "@/utils/artworkAmbience";
import { EXPRESSIVE_SPRING, TAP_SPRING } from "@/utils/motion";
import ArtistLinks from "@/modules/catalog/ArtistLinks";

const formatTime = (time) => {
  if (!time || !Number.isFinite(time)) return "0:00";
  const min = Math.floor(time / 60);
  const sec = Math.floor(time % 60);
  return `${min}:${sec < 10 ? "0" : ""}${sec}`;
};

/**
 * AcousticDock - Pure AMOLED Floating Acoustic Transport Capsule
 *
 * Docked translucent dark-clamped pill capsule with liquid scrubber expansion
 * and spring-animated transport controls.
 */
const AcousticDock = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    isPlaying,
    currentSong,
    volume,
    isMuted,
    isShuffling,
    repeatMode,
    setPlaying,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    nextSong,
    prevSong,
    currentTime,
    duration,
    setSeekTime,
    isQueueOpen,
    toggleQueue,
  } = usePlayerStore();

  const isSessionDeckOpen = useUIStore((s) => s.isSessionDeckOpen);
  const toggleSessionDeck = useUIStore((s) => s.toggleSessionDeck);
  const { isSongLiked, toggleLikeSong, requestPlaylistPicker } =
    useLibraryActions();

  const { glowRgba } = useArtworkAmbience(currentSong?.imageURL);

  if (!currentSong || location.pathname === "/player") return null;

  const progress = duration ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isSongLiked(currentSong._id);

  const volumeIcon =
    isMuted || volume === 0
      ? "volume_off"
      : volume < 0.5
        ? "volume_down"
        : "volume_up";

  const handleSeek = (clientX, rect) => {
    if (!duration || !rect?.width) return;
    const percent = Math.max(
      0,
      Math.min(1, (clientX - rect.left) / rect.width),
    );
    setSeekTime(percent * duration);
  };

  return (
    <>
      {/* Mobile Floating AMOLED Mini Capsule */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={EXPRESSIVE_SPRING}
        style={{
          backgroundImage: `linear-gradient(105deg, ${glowRgba(0.16)} 0%, rgba(9,9,11, 0.96) 55%, rgba(0, 0, 0, 0.98) 100%)`,
        }}
        className="md:hidden flex flex-col mx-3 mb-2 overflow-hidden bg-surface-low/96 shadow-[0_14px_40px_rgba(0,0,0,0.92)] border border-white/11 rounded-3xl backdrop-blur-2xl"
        role="region"
        aria-label="Active track player"
      >
        <div className="w-full h-0.75 bg-white/8 relative">
          <div
            className="absolute top-0 left-0 h-full bg-teal-400 transition-all duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center gap-3 px-3 py-2">
          <button
            type="button"
            className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer text-left"
            onClick={() => navigate("/player")}
            aria-label={`Open full player for ${currentSong.name}`}
          >
            <div className="relative w-11 h-11 rounded-[14px] overflow-hidden shrink-0 border border-white/12 bg-surface-card">
              <img
                src={getOptimizedImageUrl(currentSong.imageURL, { width: 160 })}
                alt={`${currentSong.name} by ${displayArtist(currentSong)}`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-white text-sm font-bold truncate">
                {currentSong.name}
              </h4>
              <p className="text-zinc-400 text-xs truncate">
                {displayArtist(currentSong)}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={() => toggleLikeSong(currentSong._id)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                liked ? "text-teal-400" : "text-zinc-400 hover:text-white"
              }`}
              aria-label={liked ? "Remove from liked songs" : "Like song"}
              aria-pressed={liked}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  liked ? "filled" : ""
                }`}
              >
                favorite
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={() => setPlaying(!isPlaying)}
              className="w-10 h-10 rounded-full bg-teal-500 text-black flex items-center justify-center shadow-[0_4px_18px_rgba(20,184,166,0.35)]"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={isPlaying ? "pause" : "play"}
                  initial={{ scale: 0.65, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.65, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="material-symbols-outlined text-[22px] filled"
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
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-300"
              aria-label="Next track"
            >
              <span className="material-symbols-outlined text-[24px]">
                skip_next
              </span>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Desktop Floating Pure AMOLED Acoustic Capsule */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={EXPRESSIVE_SPRING}
        style={{
          backgroundImage: `linear-gradient(95deg, ${glowRgba(0.14)} 0%, rgba(9,9,11, 0.96) 40%, rgba(8, 8, 8, 0.98) 100%)`,
        }}
        className="hidden md:flex flex-col mx-auto w-[calc(100%-2.5rem)] max-w-5xl mb-3 rounded-[26px] border border-white/11 bg-surface-low/96 shadow-[0_20px_60px_rgba(0,0,0,0.92)] backdrop-blur-2xl overflow-hidden"
        role="region"
        aria-label="Music playback bar"
      >
        {/* Top-edge interactive liquid scrubber */}
        <div
          className="relative w-full h-2 cursor-pointer group/scrub bg-white/8 flex items-center"
          role="slider"
          tabIndex={0}
          aria-label="Seek track position"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 0)}
          aria-valuenow={Math.round(currentTime || 0)}
          onClick={(e) =>
            handleSeek(e.clientX, e.currentTarget.getBoundingClientRect())
          }
          onKeyDown={(e) => {
            if (!duration) return;
            if (e.key === "ArrowRight") {
              e.preventDefault();
              setSeekTime(Math.min(currentTime + 5, duration));
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              setSeekTime(Math.max(currentTime - 5, 0));
            }
          }}
        >
          <div
            className="h-0.75 group-hover/scrub:h-full bg-teal-400 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
          <div
            className="absolute top-1/2 w-3.5 h-3.5 rounded-full bg-teal-300 opacity-0 group-hover/scrub:opacity-100 shadow-[0_0_12px_rgba(20,184,166,0.7)] pointer-events-none transition-opacity"
            style={{ left: `${progress}%`, transform: "translate(-50%, -50%)" }}
          />
        </div>

        <div className="flex items-center justify-between px-4 py-2.5 gap-4">
          {/* Track Metadata */}
          <div className="flex items-center gap-3 w-[30%] min-w-48">
            <button
              type="button"
              onClick={() => navigate("/player")}
              className="relative w-12 h-12 rounded-[14px] overflow-hidden shadow-lg border border-white/12 shrink-0 group cursor-pointer bg-surface-card"
              aria-label="Open cinema player"
            >
              <motion.img
                layoutId="activeArtworkFrame"
                src={getOptimizedImageUrl(currentSong.imageURL, { width: 160 })}
                alt={`${currentSong.name} by ${displayArtist(currentSong)}`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-lg">
                  open_in_full
                </span>
              </div>
            </button>

            <div className="flex flex-col min-w-0 flex-1">
              <button
                type="button"
                onClick={() => navigate("/player")}
                className="text-left text-white text-sm font-bold truncate hover:text-teal-300 transition-colors cursor-pointer"
                title={currentSong.name}
              >
                {currentSong.name}
              </button>
              <div className="text-zinc-400 text-xs truncate font-medium mt-0.5">
                <ArtistLinks song={currentSong} />
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={() => toggleLikeSong(currentSong._id)}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                liked
                  ? "text-teal-400 bg-teal-500/15"
                  : "text-zinc-400 hover:text-white hover:bg-surface-high"
              }`}
              aria-label={
                liked ? "Remove from liked songs" : "Save to liked songs"
              }
              aria-pressed={liked}
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  liked ? "filled" : ""
                }`}
              >
                favorite
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={() => requestPlaylistPicker(currentSong)}
              className="w-8 h-8 rounded-full text-zinc-400 hover:text-white hover:bg-surface-high flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              aria-label="Add active track to playlist"
              title="Add to playlist"
            >
              <span className="material-symbols-outlined text-[18px]">
                playlist_add
              </span>
            </motion.button>
          </div>

          {/* Center Transport */}
          <div className="flex items-center gap-3.5">
            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={toggleShuffle}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isShuffling
                  ? "text-teal-400 bg-teal-500/15"
                  : "text-zinc-400 hover:text-white hover:bg-surface-high"
              }`}
              aria-label={isShuffling ? "Disable shuffle" : "Enable shuffle"}
              aria-pressed={isShuffling}
            >
              <span className="material-symbols-outlined text-[19px]">
                shuffle
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={prevSong}
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-surface-high transition-colors cursor-pointer"
              aria-label="Previous track"
            >
              <span className="material-symbols-outlined text-[25px]">
                skip_previous
              </span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.93 }}
              transition={TAP_SPRING}
              type="button"
              onClick={() => setPlaying(!isPlaying)}
              className="w-11 h-11 rounded-full bg-teal-500 hover:bg-teal-400 text-black flex items-center justify-center shadow-[0_6px_26px_rgba(20,184,166,0.38)] relative overflow-hidden cursor-pointer"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={isPlaying ? "pause" : "play"}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="material-symbols-outlined text-[25px] filled"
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
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-surface-high transition-colors cursor-pointer"
              aria-label="Next track"
            >
              <span className="material-symbols-outlined text-[25px]">
                skip_next
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={TAP_SPRING}
              type="button"
              onClick={toggleRepeat}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                repeatMode !== "off"
                  ? "text-teal-400 bg-teal-500/15"
                  : "text-zinc-400 hover:text-white hover:bg-surface-high"
              }`}
              aria-label={`Repeat mode: ${repeatMode}`}
            >
              <span className="material-symbols-outlined text-[19px]">
                {repeatMode === "one" ? "repeat_one" : "repeat"}
              </span>
            </motion.button>
          </div>

          {/* Time, Deck & Volume */}
          <div className="flex items-center justify-end gap-2 w-[30%] min-w-52">
            <span className="text-[11px] font-mono text-zinc-400 tabular-nums hidden lg:inline mr-1">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <button
              type="button"
              className={`hidden xl:flex w-8 h-8 rounded-full items-center justify-center transition-colors cursor-pointer ${
                isSessionDeckOpen
                  ? "text-teal-300 bg-teal-500/15 border border-teal-500/35"
                  : "text-zinc-400 hover:text-white hover:bg-surface-high"
              }`}
              onClick={toggleSessionDeck}
              aria-label={
                isSessionDeckOpen ? "Collapse live deck" : "Expand live deck"
              }
              title="Toggle Live Session Deck (Q)"
            >
              <span className="material-symbols-outlined text-[18px]">
                dock_to_left
              </span>
            </button>

            <button
              type="button"
              className={`xl:hidden w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isQueueOpen
                  ? "text-teal-300 bg-teal-500/15 border border-teal-500/35"
                  : "text-zinc-400 hover:text-white hover:bg-surface-high"
              }`}
              onClick={toggleQueue}
              aria-label={isQueueOpen ? "Close queue" : "Open queue"}
              title="Queue (Q)"
            >
              <span className="material-symbols-outlined text-[18px]">
                queue_music
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/player")}
              className="w-8 h-8 rounded-full text-zinc-400 hover:text-white hover:bg-surface-high flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Open cinema mode"
              title="Cinema Mode"
            >
              <span className="material-symbols-outlined text-[18px]">
                lyrics
              </span>
            </button>

            <div className="flex items-center gap-1.5 w-24 group/vol">
              <button
                type="button"
                onClick={toggleMute}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                aria-label={isMuted || volume === 0 ? "Unmute" : "Mute"}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {volumeIcon}
                </span>
              </button>
              <div className="relative flex-1 h-4 flex items-center cursor-pointer">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  aria-label="Volume"
                />
                <div className="absolute left-0 right-0 h-1.5 bg-white/12 rounded-full overflow-hidden">
                  <div
                    className="absolute top-0 left-0 h-full bg-zinc-200 group-hover/vol:bg-teal-400 rounded-full transition-colors"
                    style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
};

export default AcousticDock;
