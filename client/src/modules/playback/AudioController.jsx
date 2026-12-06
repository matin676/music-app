import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import usePlayerStore from "@/stores/usePlayerStore";
import useUserStore from "@/stores/useUserStore";
import useUIStore from "@/stores/useUIStore";
import { songsApi } from "@/services/api/songs";
import { getOptimizedAudioUrl, getOptimizedImageUrl } from "@/utils/cloudinary";
import { displayArtist } from "@/utils/displayUtils";
import { queryClient } from "@/app/providers/QueryProvider";
import { queryKeys } from "@/hooks/queries/queryKeys";

const AudioController = () => {
  const audioRef = useRef(null);
  const prefetchAudioRef = useRef(null);
  if (!audioRef.current) audioRef.current = new Audio();
  if (!prefetchAudioRef.current) prefetchAudioRef.current = new Audio();

  const recordedPlayIdRef = useRef(null);
  const persistedDurationsRef = useRef(new Set());
  const playbackSeqRef = useRef(0);

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const isShuffling = usePlayerStore((s) => s.isShuffling);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const seekTime = usePlayerStore((s) => s.seekTime);
  const setPlaying = usePlayerStore((s) => s.setPlaying);
  const nextSong = usePlayerStore((s) => s.nextSong);
  const prevSong = usePlayerStore((s) => s.prevSong);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const setSeekTime = usePlayerStore((s) => s.setSeekTime);
  const toggleShortcuts = useUIStore((s) => s.toggleShortcuts);
  const toggleCommandPalette = useUIStore((s) => s.toggleCommandPalette);

  const user = useUserStore((s) => s.user);
  const audio = audioRef.current;

  // Global keyboard shortcuts (Command Search + Playback Controls)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleCommandPalette();
        return;
      }

      const tag = e.target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        e.target?.isContentEditable
      ) {
        return;
      }

      if (e.key === "/" && !e.shiftKey) {
        e.preventDefault();
        toggleCommandPalette();
        return;
      }

      if (e.key === "?" || (e.shiftKey && e.code === "Slash")) {
        e.preventDefault();
        toggleShortcuts();
        return;
      }

      const state = usePlayerStore.getState();
      if (!state.currentSong) return;

      if (e.code === "Space" && (tag === "BUTTON" || tag === "A")) {
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          state.setPlaying(!state.isPlaying);
          break;
        case "ArrowRight":
          e.preventDefault();
          if (state.duration) {
            state.setSeekTime(Math.min(state.currentTime + 10, state.duration));
          }
          break;
        case "ArrowLeft":
          e.preventDefault();
          state.setSeekTime(Math.max(state.currentTime - 10, 0));
          break;
        case "ArrowUp":
          e.preventDefault();
          state.setVolume(Math.min(state.volume + 0.1, 1));
          break;
        case "ArrowDown":
          e.preventDefault();
          state.setVolume(Math.max(state.volume - 0.1, 0));
          break;
        case "KeyM":
          state.toggleMute();
          break;
        case "KeyN":
          state.nextSong();
          break;
        case "KeyP":
          state.prevSong();
          break;
        case "KeyQ":
          if (window.innerWidth >= 1280) {
            useUIStore.getState().toggleSessionDeck();
          } else {
            state.toggleQueue();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleCommandPalette, toggleShortcuts]);

  // OS / Hardware Media Session Integration
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }

    if (!currentSong) {
      navigator.mediaSession.metadata = null;
      return;
    }

    if (typeof window.MediaMetadata !== "undefined") {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: currentSong.name || "Unknown Track",
        artist: displayArtist(currentSong),
        album:
          typeof currentSong.album === "object"
            ? currentSong.album?.name || "Apna Player"
            : "Apna Player",
        artwork: currentSong.imageURL
          ? [
              {
                src: getOptimizedImageUrl(currentSong.imageURL, { width: 512 }),
                sizes: "512x512",
                type: "image/jpeg",
              },
            ]
          : [],
      });
    }

    navigator.mediaSession.setActionHandler("play", () => setPlaying(true));
    navigator.mediaSession.setActionHandler("pause", () => setPlaying(false));
    navigator.mediaSession.setActionHandler("nexttrack", () => nextSong());
    navigator.mediaSession.setActionHandler("previoustrack", () => prevSong());
  }, [currentSong, nextSong, prevSong, setPlaying]);

  // Audio Element Event Listeners
  useEffect(() => {
    const handleEnded = () => {
      setPlaying(false);
      nextSong();
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      const song = usePlayerStore.getState().currentSong;
      const activeUser = useUserStore.getState().user;

      if (
        song?._id &&
        !song.duration &&
        audio.duration &&
        Number.isFinite(audio.duration)
      ) {
        const roundedDuration = Math.round(audio.duration);
        usePlayerStore.setState({
          currentSong: { ...song, duration: roundedDuration },
        });
        if (
          activeUser?.role === "admin" &&
          !persistedDurationsRef.current.has(song._id)
        ) {
          persistedDurationsRef.current.add(song._id);
          songsApi.update(song._id, { duration: roundedDuration }).catch(() => {});
        }
      }
    };

    const handleError = () => {
      setPlaying(false);
    };

    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("error", handleError);
    };
  }, [audio, setPlaying, nextSong, setCurrentTime, setDuration]);

  // Play / Pause & Track Switching with monotonic guard + AbortController
  useEffect(() => {
    const seq = ++playbackSeqRef.current;
    const abortController = new AbortController();

    const syncAudio = async () => {
      if (!currentSong?.songURL) {
        audio.pause();
        return;
      }

      const streamUrl = getOptimizedAudioUrl(currentSong.songURL);

      if (!isPlaying) {
        audio.pause();
        return;
      }

      if (audio.src !== streamUrl) {
        audio.src = streamUrl;
        audio.preload = "auto";
        audio.load();
      }

      if (currentSong._id && recordedPlayIdRef.current !== currentSong._id) {
        recordedPlayIdRef.current = currentSong._id;
        songsApi
          .incrementPlayCount(currentSong._id)
          .then(() => {
            if (user?._id) {
              queryClient.invalidateQueries({
                queryKey: queryKeys.users.history(user._id, 50),
              });
              queryClient.invalidateQueries({
                queryKey: queryKeys.recommendations.all,
              });
            }
          })
          .catch(() => {});
      }

      try {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          await playPromise;
        }
      } catch (error) {
        if (
          playbackSeqRef.current !== seq ||
          abortController.signal.aborted ||
          error?.name === "AbortError"
        ) {
          return;
        }
        setPlaying(false);

        if (error?.name === "NotSupportedError" && currentSong?._id) {
          try {
            const freshSong = await songsApi.getOne(currentSong._id, {
              signal: abortController.signal,
            });
            if (
              playbackSeqRef.current !== seq ||
              abortController.signal.aborted
            ) {
              return;
            }
            if (
              freshSong?.songURL &&
              freshSong.songURL !== currentSong.songURL
            ) {
              usePlayerStore.setState({
                currentSong: { ...currentSong, ...freshSong },
                isPlaying: true,
              });
              return;
            }
          } catch {
            if (abortController.signal.aborted) return;
          }
          if (playbackSeqRef.current === seq) {
            toast.error("Unable to play this track right now.");
          }
        }
      }
    };

    syncAudio();

    return () => {
      abortController.abort();
    };
  }, [currentSong, isPlaying, audio, setPlaying, user?._id]);

  // Prefetch next track artwork & metadata
  useEffect(() => {
    if (!queue?.length || isShuffling) return;

    let nextIdx = currentIndex + 1;
    if (nextIdx >= queue.length) {
      nextIdx = repeatMode === "all" ? 0 : -1;
    }

    const nextTrack = nextIdx >= 0 ? queue[nextIdx] : null;
    if (!nextTrack) return;

    if (nextTrack.imageURL) {
      const img = new Image();
      img.src = getOptimizedImageUrl(nextTrack.imageURL, { width: 600 });
    }

    if (nextTrack.songURL) {
      const preloader = prefetchAudioRef.current;
      const nextUrl = getOptimizedAudioUrl(nextTrack.songURL);
      if (preloader.src !== nextUrl) {
        preloader.preload = "metadata";
        preloader.src = nextUrl;
      }
    }
  }, [queue, currentIndex, repeatMode, isShuffling]);

  useEffect(() => {
    audio.volume = isMuted ? 0 : Math.max(0, Math.min(1, volume));
  }, [volume, isMuted, audio]);

  useEffect(() => {
    if (seekTime !== null && seekTime !== undefined) {
      if (Number.isFinite(seekTime)) {
        audio.currentTime = seekTime;
      }
      setSeekTime(null);
    }
  }, [seekTime, setSeekTime, audio]);

  return null;
};

export default AudioController;
