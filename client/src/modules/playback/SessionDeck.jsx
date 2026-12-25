import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import usePlayerStore from "@/stores/usePlayerStore";
import useUIStore from "@/stores/useUIStore";
import { useSimilarSongs } from "@/hooks/queries";
import { displayArtist } from "@/utils/displayUtils";
import { PILL_SPRING } from "@/utils/motion";
import ProgressiveImage from "@/modules/shared/ProgressiveImage";
import ArtistLinks from "@/modules/catalog/ArtistLinks";
import LyricsView from "./LyricsView";

/**
 * SessionDeck - Pure AMOLED Persistent Desktop Live Listening Inspector (xl+)
 */
const SessionDeck = () => {
  const navigate = useNavigate();
  const {
    currentSong,
    isPlaying,
    queue,
    currentIndex,
    setCurrentIndex,
    setPlaying,
    removeFromQueue,
    clearUpcoming,
    addToQueue,
  } = usePlayerStore();

  const isSessionDeckOpen = useUIStore((s) => s.isSessionDeckOpen);
  const toggleSessionDeck = useUIStore((s) => s.toggleSessionDeck);
  const activeTab = useUIStore((s) => s.activeSessionTab);
  const setActiveTab = useUIStore((s) => s.setActiveSessionTab);

  const { data: similarSongs = [] } = useSimilarSongs(currentSong?._id, 6, {
    enabled: Boolean(currentSong?._id && isSessionDeckOpen),
  });

  const upNext = useMemo(
    () => queue?.slice(currentIndex + 1) || [],
    [queue, currentIndex],
  );

  const queueIds = useMemo(
    () => new Set((queue || []).map((s) => s?._id)),
    [queue],
  );

  const suggestedAdditions = useMemo(
    () =>
      (Array.isArray(similarSongs) ? similarSongs : [])
        .filter((s) => s?._id && !queueIds.has(s._id))
        .slice(0, 4),
    [similarSongs, queueIds],
  );

  if (!currentSong || !isSessionDeckOpen) return null;

  return (
    <aside
      aria-label="Live listening session deck"
      className="hidden xl:flex flex-col w-84 shrink-0 border-l border-white/8 bg-surface-low pt-18 pb-24 h-full overflow-hidden"
    >
      {/* Active Track Card */}
      <div className="px-4 py-3.5 border-b border-white/8">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-teal-400">
            <span
              className={`w-1.5 h-1.5 rounded-full bg-teal-400 ${
                isPlaying ? "animate-pulse" : "opacity-50"
              }`}
            />
            Live Session
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigate("/player")}
              className="w-8 h-8 rounded-full text-zinc-400 hover:text-white hover:bg-surface-high flex items-center justify-center transition-colors cursor-pointer"
              title="Open Cinema Player"
              aria-label="Open Cinema Player"
            >
              <span className="material-symbols-outlined text-[17px]">
                open_in_full
              </span>
            </button>
            <button
              type="button"
              onClick={toggleSessionDeck}
              className="w-8 h-8 rounded-full text-zinc-400 hover:text-white hover:bg-surface-high flex items-center justify-center transition-colors cursor-pointer"
              title="Collapse Session Deck (Q)"
              aria-label="Collapse Session Deck"
            >
              <span className="material-symbols-outlined text-[17px]">
                dock_to_right
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-surface-card border border-white/8">
          <ProgressiveImage
            src={currentSong.imageURL}
            width={140}
            alt={`${currentSong.name} cover`}
            wrapperClassName="w-12 h-12 rounded-xl shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">
              {currentSong.name}
            </p>
            <div className="text-xs text-zinc-400 truncate mt-0.5">
              <ArtistLinks song={currentSong} />
            </div>
          </div>
        </div>

        {/* Expressive Liquid Mode Switch */}
        <div className="grid grid-cols-2 gap-1 mt-3 p-1 rounded-full bg-surface-card border border-white/6">
          {[
            { id: "queue", label: `Up Next (${upNext.length})` },
            { id: "lyrics", label: "Lyrics" },
          ].map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  selected ? "text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                {selected && (
                  <motion.div
                    layoutId="sessionDeckTabPill"
                    className="absolute inset-0 rounded-full bg-teal-500"
                    transition={PILL_SPRING}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 custom-scrollbar">
        {activeTab === "queue" ? (
          <div className="space-y-4">
            {upNext.length > 0 ? (
              <div>
                <div className="flex items-center justify-between px-1.5 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    Queue ({upNext.length})
                  </span>
                  <button
                    type="button"
                    onClick={clearUpcoming}
                    className="text-[11px] font-semibold text-zinc-400 hover:text-teal-300 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-1">
                  {upNext.map((song, idx) => {
                    const actualIdx = currentIndex + 1 + idx;
                    return (
                      <div
                        key={`${song._id}-${actualIdx}`}
                        className="group flex items-center gap-2.5 p-2 rounded-2xl hover:bg-surface-card transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentIndex(actualIdx);
                            setPlaying(true);
                          }}
                          className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <ProgressiveImage
                            src={song.imageURL}
                            width={100}
                            alt={song.name}
                            wrapperClassName="w-9 h-9 rounded-xl shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-zinc-100 truncate">
                              {song.name}
                            </p>
                            <p className="text-[11px] text-zinc-500 truncate">
                              {displayArtist(song)}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(actualIdx)}
                          aria-label={`Remove ${song.name}`}
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-full text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        >
                          <span className="material-symbols-outlined text-[15px]">
                            close
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center py-6 px-3 rounded-2xl bg-surface-card border border-white/6">
                <span className="material-symbols-outlined text-2xl text-zinc-600 mb-1">
                  queue_music
                </span>
                <p className="text-xs font-medium text-zinc-400">
                  End of current queue
                </p>
              </div>
            )}

            {suggestedAdditions.length > 0 && (
              <div className="pt-3 border-t border-white/8">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-400/90 px-1.5 mb-2">
                  Similar Radio • Quick Queue
                </p>
                <div className="space-y-1">
                  {suggestedAdditions.map((song) => (
                    <div
                      key={song._id}
                      className="flex items-center gap-2.5 p-2 rounded-2xl hover:bg-surface-card transition-colors"
                    >
                      <ProgressiveImage
                        src={song.imageURL}
                        width={100}
                        alt={song.name}
                        wrapperClassName="w-9 h-9 rounded-xl shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-200 truncate">
                          {song.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">
                          {displayArtist(song)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addToQueue(song);
                          toast.success(`Queued "${song.name}"`);
                        }}
                        aria-label={`Queue ${song.name}`}
                        className="w-8 h-8 rounded-full bg-surface-high hover:bg-teal-500 hover:text-black text-zinc-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                        title="Add to queue"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          add
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <LyricsView song={currentSong} compact />
        )}
      </div>
    </aside>
  );
};

export default SessionDeck;
