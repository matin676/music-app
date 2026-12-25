import { useState, useEffect, useRef } from "react";
import { songsApi } from "../services/api";
import useUserStore from "../stores/useUserStore";

const durationCache = new Map();

const loadDuration = (songURL, signal) => {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(null);
      return;
    }

    const audio = new Audio();
    let settled = false;
    let timeoutId = null;

    const settle = (val) => {
      if (settled) return;
      settled = true;
      if (timeoutId) clearTimeout(timeoutId);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("error", onError);
      signal?.removeEventListener("abort", onAbort);
      audio.src = "";
      audio.load();
      resolve(val);
    };

    const onMeta = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        settle(Math.round(audio.duration));
      } else {
        settle(null);
      }
    };
    const onError = () => settle(null);
    const onAbort = () => settle(null);

    timeoutId = setTimeout(() => settle(null), 8000);
    signal?.addEventListener("abort", onAbort, { once: true });

    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("error", onError);
    audio.preload = "metadata";
    audio.src = songURL;
  });
};

export const useSongDurations = (songs) => {
  const [resolvedSongs, setResolvedSongs] = useState([]);
  const songsKeyRef = useRef("");

  useEffect(() => {
    if (!songs || songs.length === 0) {
      songsKeyRef.current = "";
      setResolvedSongs((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const merged = songs.map((s) => {
      if (s.duration && s.duration > 0) return s;
      const cached = durationCache.get(s._id);
      if (cached && cached > 0) return { ...s, duration: cached };
      return s;
    });

    const resolvedKey = merged
      .map((s) => `${s._id}:${s.duration || 0}`)
      .join(",");

    setResolvedSongs((prev) => {
      const prevKey = prev
        .map((s) => `${s._id}:${s.duration || 0}`)
        .join(",");
      return prevKey === resolvedKey ? prev : merged;
    });

    const idKey = songs.map((s) => s._id).join(",");
    if (idKey === songsKeyRef.current) return;
    songsKeyRef.current = idKey;

    const needResolving = songs.filter(
      (s) => !s.duration && s.songURL && !durationCache.has(s._id),
    );
    if (needResolving.length === 0) return;

    const controller = new AbortController();

    const processSequentially = async () => {
      const isAdmin = useUserStore.getState().user?.role === "admin";
      for (const song of needResolving) {
        if (controller.signal.aborted) break;
        const duration = await loadDuration(song.songURL, controller.signal);
        if (controller.signal.aborted) break;

        if (duration && duration > 0) {
          durationCache.set(song._id, duration);
          setResolvedSongs((prev) =>
            prev.map((s) => (s._id === song._id ? { ...s, duration } : s)),
          );
          if (isAdmin) {
            songsApi.update(song._id, { duration }).catch(() => {});
          }
        } else {
          durationCache.set(song._id, -1);
        }
      }
    };

    processSequentially();

    return () => {
      controller.abort();
    };
  }, [songs]);

  return resolvedSongs;
};
