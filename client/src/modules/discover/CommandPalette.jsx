import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import usePlayerStore from "@/stores/usePlayerStore";
import useUIStore from "@/stores/useUIStore";
import useUserStore from "@/stores/useUserStore";
import { useSongs, useArtists, useAlbums } from "@/hooks/queries";
import { displayArtist } from "@/utils/displayUtils";
import ProgressiveImage from "@/modules/shared/ProgressiveImage";

/**
 * CommandPalette — Instant Keyboard-First Global Launcher (⌘K / /)
 */
const CommandPalette = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const play = usePlayerStore((s) => s.play);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const user = useUserStore((s) => s.user);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setDebouncedQuery("");
      setSelectedIndex(0);
      return;
    }
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 200);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: matchingSongs = [], isFetching } = useSongs(
    { search: debouncedQuery, limit: 8 },
    { enabled: isOpen && debouncedQuery.length > 0 },
  );
  const { data: allArtists = [] } = useArtists({}, { enabled: isOpen });
  const { data: allAlbums = [] } = useAlbums({}, { enabled: isOpen });

  const matchingArtists = useMemo(() => {
    if (!debouncedQuery) return allArtists.slice(0, 3);
    const q = debouncedQuery.toLowerCase();
    return allArtists
      .filter((a) => a?.name?.toLowerCase().includes(q))
      .slice(0, 4);
  }, [allArtists, debouncedQuery]);

  const matchingAlbums = useMemo(() => {
    if (!debouncedQuery) return [];
    const q = debouncedQuery.toLowerCase();
    return allAlbums
      .filter((a) => a?.name?.toLowerCase().includes(q))
      .slice(0, 4);
  }, [allAlbums, debouncedQuery]);

  const items = useMemo(() => {
    const list = [];

    if (debouncedQuery) {
      matchingSongs.forEach((song, idx) => {
        list.push({
          id: `song-${song._id}`,
          kind: "track",
          title: song.name,
          subtitle: displayArtist(song),
          image: song.imageURL,
          action: () => {
            play(song, matchingSongs, idx);
            onClose();
          },
        });
      });
      matchingArtists.forEach((artist) => {
        list.push({
          id: `artist-${artist._id}`,
          kind: "artist",
          title: artist.name,
          subtitle: artist.verified ? "Verified Artist" : "Artist",
          image: artist.imageURL,
          action: () => {
            navigate(`/artist/${artist._id}`);
            onClose();
          },
        });
      });
      matchingAlbums.forEach((album) => {
        list.push({
          id: `album-${album._id}`,
          kind: "album",
          title: album.name,
          subtitle:
            typeof album.artist === "object"
              ? album.artist?.name || "Album"
              : album.artist || "Album",
          image: album.imageURL,
          action: () => {
            navigate(`/album/${album._id}`);
            onClose();
          },
        });
      });
    } else {
      if (currentSong) {
        list.push({
          id: "cmd-cinema",
          kind: "command",
          icon: "open_in_full",
          title: "Open Cinema Player",
          subtitle: `Currently playing ${currentSong.name}`,
          action: () => {
            navigate("/player");
            onClose();
          },
        });
      }
      list.push(
        {
          id: "cmd-explore",
          kind: "command",
          icon: "explore",
          title: "Browse All Genres & Moods",
          subtitle: "Filter catalog by genre or vibe",
          action: () => {
            navigate("/browse");
            onClose();
          },
        },
        {
          id: "cmd-playlist",
          kind: "command",
          icon: "playlist_add",
          title: "Create New Playlist",
          subtitle: user ? "Build a custom collection" : "Sign in to curate",
          action: () => {
            navigate("/library/newPlaylist");
            onClose();
          },
        },
        {
          id: "cmd-shuffle",
          kind: "command",
          icon: "shuffle",
          title: "Toggle Queue Shuffle",
          subtitle: "Randomize upcoming session order",
          action: () => {
            toggleShuffle();
            onClose();
          },
        },
        {
          id: "cmd-shortcuts",
          kind: "command",
          icon: "keyboard",
          title: "Keyboard Shortcuts Reference",
          subtitle: "View all studio playback hotkeys",
          action: () => {
            onClose();
            setShortcutsOpen(true);
          },
        },
      );
      matchingArtists.forEach((artist) => {
        list.push({
          id: `featured-artist-${artist._id}`,
          kind: "artist",
          title: artist.name,
          subtitle: "Jump to Artist Page",
          image: artist.imageURL,
          action: () => {
            navigate(`/artist/${artist._id}`);
            onClose();
          },
        });
      });
    }

    return list;
  }, [
    debouncedQuery,
    matchingSongs,
    matchingArtists,
    matchingAlbums,
    currentSong,
    user,
    play,
    navigate,
    onClose,
    toggleShuffle,
    setShortcutsOpen,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [items.length, debouncedQuery]);

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length > 0) setSelectedIndex((i) => (i + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length > 0) {
        setSelectedIndex((i) => (i - 1 + items.length) % items.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (items[selectedIndex]) {
        items[selectedIndex].action();
      } else if (debouncedQuery) {
        navigate(`/browse?q=${encodeURIComponent(debouncedQuery)}`);
        onClose();
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[650] bg-black/75 backdrop-blur-md flex items-start justify-center pt-16 sm:pt-24 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Command Search"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.16 }}
            onKeyDown={handleKeyDown}
            className="w-full max-w-xl rounded-2xl bg-[#14141c] border border-white/14 shadow-2xl overflow-hidden"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 h-14 border-b border-white/8">
              <span className="material-symbols-outlined text-amber-400 text-[22px]">
                search
              </span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Play a track, jump to an artist, or run a command..."
                aria-label="Command search input"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 outline-none"
              />
              {isFetching && (
                <div className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
              )}
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 font-mono text-[10px] text-zinc-400">
                ESC
              </kbd>
            </div>

            {/* Results List */}
            <div className="max-h-96 overflow-y-auto p-2 custom-scrollbar">
              {items.length > 0 ? (
                <div className="space-y-0.5">
                  {items.map((item, idx) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={item.action}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                          active
                            ? "bg-amber-500/15 text-white border border-amber-500/25"
                            : "text-zinc-300 hover:bg-white/[0.05] border border-transparent"
                        }`}
                      >
                        {item.kind === "command" ? (
                          <div className="w-9 h-9 rounded-lg bg-white/[0.06] text-amber-400 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[19px]">
                              {item.icon}
                            </span>
                          </div>
                        ) : (
                          <ProgressiveImage
                            src={item.image}
                            width={80}
                            alt={item.title}
                            fallbackIcon={
                              item.kind === "artist" ? "person" : "music_note"
                            }
                            wrapperClassName={`w-9 h-9 shrink-0 ${
                              item.kind === "artist"
                                ? "rounded-full"
                                : "rounded-lg"
                            }`}
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-white/[0.06] text-zinc-400 shrink-0">
                          {item.kind}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-zinc-500 text-sm">
                  No direct matches for &ldquo;{debouncedQuery}&rdquo;. Press
                  Enter for full catalog search.
                </div>
              )}
            </div>

            {debouncedQuery && (
              <div className="px-4 py-2.5 border-t border-white/8 bg-white/[0.02] flex items-center justify-between text-xs text-zinc-400">
                <span>Press Enter on a track to play immediately</span>
                <button
                  type="button"
                  onClick={() => {
                    navigate(
                      `/browse?q=${encodeURIComponent(debouncedQuery)}`,
                    );
                    onClose();
                  }}
                  className="text-amber-400 hover:underline font-semibold"
                >
                  Full Explore Results →
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CommandPalette;
