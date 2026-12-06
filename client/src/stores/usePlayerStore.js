import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

const shuffleRemainingQueue = (items, currentSongId) => {
  const copy = [...items];
  const currentIdx = currentSongId
    ? copy.findIndex((s) => s?._id === currentSongId)
    : -1;
  const active = currentIdx >= 0 ? copy.splice(currentIdx, 1)[0] : null;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return active ? [active, ...copy] : copy;
};

const usePlayerStore = create(
  devtools(
    persist(
      (set, get) => ({
        // Persisted playback state
        isPlaying: false,
        currentSong: null,
        queue: [],
        originalQueue: [],
        currentIndex: -1,
        volume: 0.85,
        isMuted: false,
        isShuffling: false,
        repeatMode: "off", // 'off' | 'all' | 'one'

        // Transient playback state
        currentTime: 0,
        duration: 0,
        seekTime: null,
        isQueueOpen: false,

        // Actions
        setPlaying: (isPlaying) => set({ isPlaying: Boolean(isPlaying) }),
        toggleQueue: () =>
          set((state) => ({ isQueueOpen: !state.isQueueOpen })),
        setQueueOpen: (open) => set({ isQueueOpen: Boolean(open) }),

        /**
         * Primary playback entry point with explicit queue context.
         */
        play: (song, songList = [], index = 0) => {
          if (!song) return;
          const { currentSong, isShuffling } = get();
          if (currentSong?._id && currentSong._id === song._id) {
            set((state) => ({ isPlaying: !state.isPlaying }));
            return;
          }

          const baseQueue = songList.length > 0 ? [...songList] : [song];
          if (isShuffling && baseQueue.length > 1) {
            const shuffled = shuffleRemainingQueue(baseQueue, song._id);
            set({
              currentSong: song,
              originalQueue: baseQueue,
              queue: shuffled,
              currentIndex: 0,
              isPlaying: true,
              currentTime: 0,
            });
            return;
          }

          const resolvedIndex =
            index >= 0 && index < baseQueue.length
              ? index
              : Math.max(
                  0,
                  baseQueue.findIndex((s) => s?._id === song._id),
                );

          set({
            currentSong: song,
            originalQueue: baseQueue,
            queue: baseQueue,
            currentIndex: resolvedIndex,
            isPlaying: true,
            currentTime: 0,
          });
        },

        setSong: (song) => {
          if (!song) return;
          const { currentSong, queue } = get();
          if (currentSong?._id === song._id) {
            set((state) => ({ isPlaying: !state.isPlaying }));
            return;
          }
          const indexInQueue = queue.findIndex((s) => s?._id === song._id);
          const nextQueue = indexInQueue !== -1 ? queue : [song];
          set({
            currentSong: song,
            queue: nextQueue,
            originalQueue: indexInQueue !== -1 ? get().originalQueue : [song],
            isPlaying: true,
            currentTime: 0,
            currentIndex: indexInQueue !== -1 ? indexInQueue : 0,
          });
        },

        setQueue: (queue) => set({ queue, originalQueue: queue }),

        addToQueue: (song) => {
          if (!song?._id) return;
          const { queue, originalQueue, currentSong } = get();
          if (!currentSong) {
            set({
              currentSong: song,
              queue: [song],
              originalQueue: [song],
              currentIndex: 0,
              isPlaying: true,
              currentTime: 0,
            });
            return;
          }
          if (queue.some((s) => s?._id === song._id)) return;
          set({
            queue: [...queue, song],
            originalQueue: [...originalQueue, song],
          });
        },

        removeFromQueue: (indexToRemove) => {
          const { queue, currentIndex, originalQueue } = get();
          if (
            indexToRemove < 0 ||
            indexToRemove >= queue.length ||
            indexToRemove === currentIndex
          ) {
            return;
          }
          const removed = queue[indexToRemove];
          const nextQueue = queue.filter((_, i) => i !== indexToRemove);
          const nextIndex =
            indexToRemove < currentIndex ? currentIndex - 1 : currentIndex;
          set({
            queue: nextQueue,
            originalQueue: originalQueue.filter((s) => s?._id !== removed?._id),
            currentIndex: nextIndex,
          });
        },

        clearUpcoming: () => {
          const { queue, currentIndex } = get();
          if (currentIndex < 0 || currentIndex >= queue.length) return;
          const keep = queue.slice(0, currentIndex + 1);
          set({ queue: keep, originalQueue: keep });
        },

        setCurrentIndex: (index) => {
          const { queue } = get();
          if (index < 0 || index >= queue.length) return;
          set({
            currentIndex: index,
            currentSong: queue[index],
            currentTime: 0,
          });
        },

        nextSong: () => {
          const { queue, currentIndex, repeatMode, isShuffling } = get();
          if (queue.length === 0) return;

          if (repeatMode === "one") {
            set({ seekTime: 0, currentTime: 0, isPlaying: true });
            return;
          }

          let nextIndex = currentIndex + 1;
          if (nextIndex >= queue.length) {
            if (repeatMode === "all" || isShuffling) {
              nextIndex = 0;
            } else {
              set({ isPlaying: false });
              return;
            }
          }

          set({
            currentIndex: nextIndex,
            currentSong: queue[nextIndex],
            isPlaying: true,
            currentTime: 0,
          });
        },

        prevSong: () => {
          const { queue, currentIndex, currentTime, repeatMode } = get();
          if (queue.length === 0) return;

          if (currentTime > 3) {
            set({ seekTime: 0, currentTime: 0 });
            return;
          }

          let prevIndex = currentIndex - 1;
          if (prevIndex < 0) {
            prevIndex = repeatMode === "all" ? queue.length - 1 : 0;
          }

          set({
            currentIndex: prevIndex,
            currentSong: queue[prevIndex],
            isPlaying: true,
            currentTime: 0,
          });
        },

        toggleShuffle: () => {
          const { isShuffling, queue, originalQueue, currentSong } = get();
          if (!isShuffling) {
            const source = originalQueue.length > 0 ? originalQueue : queue;
            const shuffled = shuffleRemainingQueue(source, currentSong?._id);
            set({
              isShuffling: true,
              originalQueue: source,
              queue: shuffled,
              currentIndex: currentSong ? 0 : -1,
            });
          } else {
            const restored = originalQueue.length > 0 ? originalQueue : queue;
            const idx = currentSong
              ? restored.findIndex((s) => s?._id === currentSong._id)
              : -1;
            set({
              isShuffling: false,
              queue: restored,
              currentIndex: idx >= 0 ? idx : 0,
            });
          }
        },

        toggleRepeat: () =>
          set((state) => {
            const modes = ["off", "all", "one"];
            const current = modes.indexOf(state.repeatMode);
            return { repeatMode: modes[(current + 1) % modes.length] };
          }),

        setVolume: (volume) => {
          const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
          set({ volume: clamped, isMuted: clamped === 0 });
        },

        toggleMute: () =>
          set((state) => ({ isMuted: !state.isMuted })),

        setCurrentTime: (currentTime) => set({ currentTime }),
        setDuration: (duration) => set({ duration }),
        setSeekTime: (seekTime) => set({ seekTime }),
      }),
      {
        name: "player-storage",
        partialize: (state) => ({
          volume: state.volume,
          isMuted: state.isMuted,
          repeatMode: state.repeatMode,
          isShuffling: state.isShuffling,
          currentSong: state.currentSong,
          queue: state.queue,
          originalQueue: state.originalQueue,
          currentIndex: state.currentIndex,
        }),
      },
    ),
    { name: "PlayerStore" },
  ),
);

export default usePlayerStore;
