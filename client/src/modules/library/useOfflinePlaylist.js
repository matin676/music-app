import { useState, useEffect, useCallback } from "react";
import {
  isPlaylistOffline,
  savePlaylistOffline,
  removeOfflinePlaylist,
  getOfflinePlaylist,
  supportsOffline,
} from "@/utils/offlineStorage";

export const useOfflinePlaylist = (playlistId, playlistData = null) => {
  const [isOffline, setIsOffline] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!playlistId || !supportsOffline()) {
      setIsOffline(false);
      return;
    }

    let cancelled = false;
    isPlaylistOffline(playlistId).then((offline) => {
      if (!cancelled) setIsOffline(offline);
    });
    return () => {
      cancelled = true;
    };
  }, [playlistId]);

  const download = useCallback(async () => {
    if (!playlistData || !supportsOffline()) {
      setError("Offline not supported or playlist data not available");
      return false;
    }

    setIsDownloading(true);
    setProgress(0);
    setError(null);

    try {
      await savePlaylistOffline(playlistData, setProgress);
      setIsOffline(true);
      setIsDownloading(false);
      return true;
    } catch (err) {
      setError(err.message);
      setIsDownloading(false);
      return false;
    }
  }, [playlistData]);

  const remove = useCallback(async () => {
    if (!playlistId) return false;
    try {
      await removeOfflinePlaylist(playlistId);
      setIsOffline(false);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }, [playlistId]);

  const getOfflineData = useCallback(async () => {
    if (!playlistId) return null;
    return getOfflinePlaylist(playlistId);
  }, [playlistId]);

  return {
    isOffline,
    isDownloading,
    progress,
    error,
    download,
    remove,
    getOfflineData,
    isSupported: supportsOffline(),
  };
};

export default useOfflinePlaylist;
