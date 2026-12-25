import { motion, AnimatePresence } from "framer-motion";
import usePlayerStore from "@/stores/usePlayerStore";
import { displayArtist } from "@/utils/displayUtils";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { SHEET_DRAWER_VARIANTS, MODAL_OVERLAY_VARIANTS } from "@/utils/motion";

const QueuePanel = () => {
  const {
    isQueueOpen,
    toggleQueue,
    queue,
    currentIndex,
    currentSong,
    setCurrentIndex,
    setPlaying,
    removeFromQueue,
    clearUpcoming,
  } = usePlayerStore();

  const upNext = queue?.slice(currentIndex + 1) || [];
  const recentlyPlayed = queue?.slice(0, Math.max(0, currentIndex)) || [];

  const handlePlaySong = (index) => {
    setCurrentIndex(index);
    setPlaying(true);
  };

  return (
    <AnimatePresence>
      {isQueueOpen && (
        <>
          <motion.button
            type="button"
            aria-label="Close queue"
            variants={MODAL_OVERLAY_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 cursor-default"
            onClick={toggleQueue}
          />

          <motion.aside
            aria-label="Playback queue"
            variants={SHEET_DRAWER_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed bottom-40 md:bottom-24 right-0 md:right-5 w-full md:w-96 max-h-[calc(100vh-172px)] md:max-h-[calc(100vh-120px)] bg-surface-low/98 backdrop-blur-2xl border border-white/12 rounded-t-[28px] md:rounded-[26px] z-40 flex flex-col shadow-[0_24px_70px_rgba(0,0,0,0.95)]"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/8">
              <div>
                <h2 className="font-display text-base font-extrabold text-white">
                  Up Next
                </h2>
                <p className="text-xs font-mono text-zinc-400">
                  {queue.length} {queue.length === 1 ? "track" : "tracks"} in session
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {upNext.length > 0 && (
                  <button
                    type="button"
                    onClick={clearUpcoming}
                    className="px-3 py-1 rounded-full text-xs font-semibold text-zinc-400 hover:text-teal-300 bg-surface-card hover:bg-surface-high transition-colors cursor-pointer"
                  >
                    Clear up next
                  </button>
                )}
                <button
                  type="button"
                  className="w-8 h-8 rounded-full bg-surface-card hover:bg-surface-high text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  onClick={toggleQueue}
                  aria-label="Close queue"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    close
                  </span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {currentSong && (
                <div className="p-4 border-b border-white/[0.07] bg-teal-500/[0.07]">
                  <p className="text-[10.5px] font-bold text-teal-400 uppercase tracking-widest mb-2">
                    Now Playing
                  </p>
                  <div className="flex items-center gap-3">
                    <img
                      src={getOptimizedImageUrl(currentSong.imageURL, { width: 120 })}
                      alt={`${currentSong.name} cover`}
                      className="w-11 h-11 rounded-xl object-cover border border-white/12"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate font-bold">
                        {currentSong.name}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        {displayArtist(currentSong)}
                      </p>
                    </div>
                    <div className="flex gap-1 items-end h-3.5" aria-hidden="true">
                      <div className="w-1 h-full bg-teal-400 rounded-full animate-eq-1" />
                      <div className="w-1 h-full bg-teal-400 rounded-full animate-eq-2" />
                      <div className="w-1 h-full bg-teal-400 rounded-full animate-eq-3" />
                    </div>
                  </div>
                </div>
              )}

              {upNext.length > 0 && (
                <div className="p-3">
                  <p className="text-[10.5px] font-bold text-zinc-500 uppercase tracking-widest px-2 mb-2">
                    Next From Queue ({upNext.length})
                  </p>
                  <div className="space-y-1">
                    {upNext.map((song, i) => {
                      const actualIndex = currentIndex + 1 + i;
                      return (
                        <div
                          key={`${song._id}-${actualIndex}`}
                          className="flex items-center gap-3 p-2 rounded-2xl hover:bg-surface-card transition-colors group"
                        >
                          <button
                            type="button"
                            onClick={() => handlePlaySong(actualIndex)}
                            className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <span className="w-4 text-[11px] font-mono text-zinc-500 text-center">
                              {i + 1}
                            </span>
                            <img
                              src={getOptimizedImageUrl(song.imageURL, { width: 100 })}
                              alt={`${song.name} cover`}
                              className="w-9 h-9 rounded-xl object-cover shrink-0 border border-white/8"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-zinc-100 truncate font-semibold group-hover:text-teal-300 transition-colors">
                                {song.name}
                              </p>
                              <p className="text-xs text-zinc-400 truncate">
                                {displayArtist(song)}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeFromQueue(actualIndex)}
                            aria-label={`Remove ${song.name} from queue`}
                            className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-500 hover:text-red-400 transition-all rounded-full hover:bg-red-500/10"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              close
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {recentlyPlayed.length > 0 && (
                <div className="p-3 border-t border-white/6">
                  <p className="text-[10.5px] font-bold text-zinc-500 uppercase tracking-widest px-2 mb-2">
                    Played Earlier
                  </p>
                  <div className="space-y-1">
                    {recentlyPlayed.map((song, i) => (
                      <button
                        type="button"
                        key={`${song._id}-${i}`}
                        onClick={() => handlePlaySong(i)}
                        className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-surface-card cursor-pointer transition opacity-65 hover:opacity-100 text-left"
                      >
                        <img
                          src={getOptimizedImageUrl(song.imageURL, { width: 100 })}
                          alt={`${song.name} cover`}
                          className="w-9 h-9 rounded-xl object-cover border border-white/8"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-zinc-200 truncate font-medium">
                            {song.name}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {displayArtist(song)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {upNext.length === 0 && recentlyPlayed.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center px-6">
                  <span className="material-symbols-outlined text-4xl text-zinc-600 mb-3">
                    queue_music
                  </span>
                  <p className="text-sm text-zinc-300 font-semibold">
                    Queue is clear
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Select any track or playlist to build an upcoming session.
                  </p>
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default QueuePanel;
