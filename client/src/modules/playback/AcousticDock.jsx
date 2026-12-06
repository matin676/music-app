import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FastAverageColor } from "fast-average-color";
import { useNavigate, useLocation } from "react-router-dom";
import usePlayerStore from "@/stores/usePlayerStore";
import useUIStore from "@/stores/useUIStore";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import { displayArtist } from "@/utils/displayUtils";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import ArtistLinks from "@/modules/catalog/ArtistLinks";

const formatTime = (time) => {
  if (!time || !Number.isFinite(time)) return "0:00";
  const min = Math.floor(time / 60);
  const sec = Math.floor(time % 60);
  return `${min}:${sec < 10 ? "0" : ""}${sec}`;
};

/**
 * AcousticDock — Floating Acoustic Transport Capsule
 *
 * Replaces traditional edge-to-edge bottom bars with an ambient,
 * centered studio capsule on desktop and thumb-zone mini-capsule on mobile.
 */
const AcousticDock = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const facRef = useRef(null);
  const [ambientTint, setAmbientTint] = useState("rgba(20, 20, 28, 0.94)");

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

  useEffect(() => {
    facRef.current = new FastAverageColor();
    return () => {
      facRef.current?.destroy();
      facRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!currentSong?.imageURL || !facRef.current) {
      setAmbientTint("rgba(20, 20, 28, 0.94)");
      return;
    }

    facRef.current
      .getColorAsync(
        getOptimizedImageUrl(currentSong.imageURL, { width: 120 }),
        { crossOrigin: "Anonymous" },
      )
      .then((color) => {
        if (cancelled) return;
        const [r, g, b] = color.value;
        setAmbientTint(
          `rgba(${Math.round(r * 0.28)}, ${Math.round(g * 0.28)}, ${Math.round(b * 0.28)}, 0.94)`,
        );
      })
      .catch(() => {
        if (!cancelled) {
          setAmbientTint("rgba(20, 20, 28, 0.94)");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentSong?._id, currentSong?.imageURL]);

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
    const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setSeekTime(percent * duration);
  };

  return (
    <>
      {/* Mobile Floating Mini Capsule */}
      <motion.div
        animate={{ backgroundColor: ambientTint }}
        transition={{ duration: 0.35 }}
        className="md:hidden flex flex-col mx-2.5 mb-2 overflow-hidden shadow-2xl border border-white/12 rounded-2xl backdrop-blur-xl"
        role="region"
        aria-label="Active track player"
      >
        <div className="w-full h-1 bg-white/10 relative">
          <div
            className="absolute top-0 left-0 h-full bg-amber-400 transition-all duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center gap-3 px-3 py-2.5">
          <button
            type="button"
            className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer text-left"
            onClick={() => navigate("/player")}
            aria-label={`Open full player for ${currentSong.name}`}
          >
            <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-white/10">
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
            <button
              type="button"
              onClick={() => toggleLikeSong(currentSong._id)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                liked ? "text-amber-400" : "text-zinc-400 hover:text-white"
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
            </button>

            <button
              type="button"
              onClick={() => setPlaying(!isPlaying)}
              className="w-10 h-10 rounded-full bg-amber-500 text-zinc-950 flex items-center justify-center active:scale-95 shadow-md"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              <span className="material-symbols-outlined text-[22px] filled">
                {isPlaying ? "pause" : "play_arrow"}
              </span>
            </button>

            <button
              type="button"
              onClick={nextSong}
              className="w-9 h-9 flex items-center justify-center text-zinc-300 active:scale-95"
              aria-label="Next track"
            >
              <span className="material-symbols-outlined text-[24px]">
                skip_next
              </span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Desktop Floating Studio Acoustic Capsule */}
      <motion.div
        animate={{ backgroundColor: ambientTint }}
        transition={{ duration: 0.45 }}
        className="hidden md:flex flex-col mx-auto w-[calc(100%-2.5rem)] max-w-5xl mb-3 rounded-2xl border border-white/14 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-2xl overflow-hidden"
        role="region"
        aria-label="Music playback bar"
      >
        {/* Top-edge interactive progress scrubber */}
        <div
          className="relative w-full h-2 cursor-pointer group/scrub bg-white/10"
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
            className="absolute top-0 left-0 h-full bg-amber-400 transition-[height]"
            style={{ width: `${progress}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-300 opacity-0 group-hover/scrub:opacity-100 shadow-md pointer-events-none transition-opacity"
            style={{ left: `${progress}%`, transform: "translate(-50%, -50%)" }}
          />
        </div>

        <div className="flex items-center justify-between px-4 py-2.5 gap-4">
          {/* Track Metadata */}
          <div className="flex items-center gap-3 w-[30%] min-w-48">
            <button
              type="button"
              onClick={() => navigate("/player")}
              className="relative w-12 h-12 rounded-xl overflow-hidden shadow-lg border border-white/12 shrink-0 group cursor-pointer"
              aria-label="Open cinema player"
            >
              <img
                src={getOptimizedImageUrl(currentSong.imageURL, { width: 160 })}
                alt={`${currentSong.name} by ${displayArtist(currentSong)}`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-lg">
                  open_in_full
                </span>
              </div>
            </button>

            <div className="flex flex-col min-w-0 flex-1">
              <button
                type="button"
                onClick={() => navigate("/player")}
                className="text-left text-white text-sm font-bold truncate hover:text-amber-300 transition-colors cursor-pointer"
                title={currentSong.name}
              >
                {currentSong.name}
              </button>
              <div className="text-zinc-400 text-xs truncate font-medium mt-0.5">
                <ArtistLinks song={currentSong} />
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleLikeSong(currentSong._id)}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                liked
                  ? "text-amber-400 bg-amber-500/12"
                  : "text-zinc-400 hover:text-white hover:bg-white/8"
              }`}
              aria-label={liked ? "Remove from liked songs" : "Save to liked songs"}
              aria-pressed={liked}
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  liked ? "filled" : ""
                }`}
              >
                favorite
              </span>
            </button>

            <button
              type="button"
              onClick={() => requestPlaylistPicker(currentSong)}
              className="w-8 h-8 rounded-full text-zinc-400 hover:text-white hover:bg-white/8 flex items-center justify-center transition-colors shrink-0"
              aria-label="Add active track to playlist"
              title="Add to playlist"
            >
              <span className="material-symbols-outlined text-[18px]">
                playlist_add
              </span>
            </button>
          </div>

          {/* Center Transport */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                isShuffling
                  ? "text-amber-400 bg-amber-500/12"
                  : "text-zinc-400 hover:text-white"
              }`}
              aria-label={isShuffling ? "Disable shuffle" : "Enable shuffle"}
              aria-pressed={isShuffling}
            >
              <span className="material-symbols-outlined text-[19px]">
                shuffle
              </span>
            </button>

            <button
              type="button"
              onClick={prevSong}
              className="text-zinc-300 hover:text-white transition active:scale-95"
              aria-label="Previous track"
            >
              <span className="material-symbols-outlined text-[26px]">
                skip_previous
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPlaying(!isPlaying)}
              className="w-10 h-10 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-[0_6px_22px_rgba(245,158,11,0.35)] relative overflow-hidden cursor-pointer"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={isPlaying ? "pause" : "play"}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="material-symbols-outlined text-[24px] filled"
                >
                  {isPlaying ? "pause" : "play_arrow"}
                </motion.span>
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={nextSong}
              className="text-zinc-300 hover:text-white transition active:scale-95"
              aria-label="Next track"
            >
              <span className="material-symbols-outlined text-[26px]">
                skip_next
              </span>
            </button>

            <button
              type="button"
              onClick={toggleRepeat}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                repeatMode !== "off"
                  ? "text-amber-400 bg-amber-500/12"
                  : "text-zinc-400 hover:text-white"
              }`}
              aria-label={`Repeat mode: ${repeatMode}`}
            >
              <span className="material-symbols-outlined text-[19px]">
                {repeatMode === "one" ? "repeat_one" : "repeat"}
              </span>
            </button>
          </div>

          {/* Time, Deck & Volume */}
          <div className="flex items-center justify-end gap-2.5 w-[30%] min-w-52">
            <span className="text-[11px] font-mono text-zinc-400 tabular-nums hidden lg:inline">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            {/* Desktop Session Deck Toggle */}
            <button
              type="button"
              className={`hidden xl:flex w-8 h-8 rounded-xl items-center justify-center transition-colors ${
                isSessionDeckOpen
                  ? "text-amber-300 bg-amber-500/15 border border-amber-500/30"
                  : "text-zinc-400 hover:text-white hover:bg-white/8"
              }`}
              onClick={toggleSessionDeck}
              aria-label={
                isSessionDeckOpen ? "Collapse live deck" : "Expand live deck"
              }
              title="Toggle Live Session Deck (Q)"
            >
              <span className="material-symbols-outlined text-[19px]">
                dock_to_left
              </span>
            </button>

            {/* Compact Queue Drawer Toggle (< xl) */}
            <button
              type="button"
              className={`xl:hidden w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                isQueueOpen
                  ? "text-amber-300 bg-amber-500/15 border border-amber-500/30"
                  : "text-zinc-400 hover:text-white hover:bg-white/8"
              }`}
              onClick={toggleQueue}
              aria-label={isQueueOpen ? "Close queue" : "Open queue"}
              title="Queue (Q)"
            >
              <span className="material-symbols-outlined text-[19px]">
                queue_music
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/player")}
              className="w-8 h-8 rounded-xl text-zinc-400 hover:text-white hover:bg-white/8 flex items-center justify-center transition-colors"
              aria-label="Open cinema mode"
              title="Cinema Mode"
            >
              <span className="material-symbols-outlined text-[19px]">
                lyrics
              </span>
            </button>

            <div className="flex items-center gap-1.5 w-24 group/vol">
              <button
                type="button"
                onClick={toggleMute}
                className="text-zinc-400 hover:text-white transition-colors"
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
                    className="absolute top-0 left-0 h-full bg-zinc-200 group-hover/vol:bg-amber-400 rounded-full transition-colors"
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
