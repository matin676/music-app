/**
 * Offline Storage Utilities
 *
 * IndexedDB wrapper for managing offline playlist storage.
 * Supports caching playlist metadata and audio blobs.
 */

const DB_NAME = "musicapp-offline";
const DB_VERSION = 1;
const STORES = {
  playlists: "playlists",
  songs: "songs",
  audioBlobs: "audioBlobs",
};

/**
 * Open IndexedDB connection
 */
export const openDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Playlists store
      if (!db.objectStoreNames.contains(STORES.playlists)) {
        const playlistStore = db.createObjectStore(STORES.playlists, {
          keyPath: "_id",
        });
        playlistStore.createIndex("downloadedAt", "downloadedAt", {
          unique: false,
        });
      }

      // Songs store (metadata only)
      if (!db.objectStoreNames.contains(STORES.songs)) {
        const songStore = db.createObjectStore(STORES.songs, {
          keyPath: "_id",
        });
        songStore.createIndex("playlistId", "playlistId", { unique: false });
      }

      // Audio blobs store
      if (!db.objectStoreNames.contains(STORES.audioBlobs)) {
        db.createObjectStore(STORES.audioBlobs, { keyPath: "songId" });
      }
    };
  });
};

/**
 * Check if a playlist is available offline
 */
export const isPlaylistOffline = async (playlistId) => {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.playlists, "readonly");
      const store = tx.objectStore(STORES.playlists);
      const request = store.get(playlistId);

      request.onsuccess = () => resolve(!!request.result);
      request.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
};

/**
 * Save a playlist for offline use
 * @param {Object} playlist - Playlist object with songs
 * @param {Function} onProgress - Progress callback (0-100)
 */
export const savePlaylistOffline = async (playlist, onProgress = () => {}) => {
  const db = await openDB();
  const songs = playlist.songs || [];
  let completed = 0;

  // Save playlist metadata
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.playlists, "readwrite");
    const store = tx.objectStore(STORES.playlists);
    store.put({
      ...playlist,
      downloadedAt: new Date().toISOString(),
      songCount: songs.length,
    });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });

  // Save each song and its audio
  for (const songItem of songs) {
    const song = songItem.songId || songItem;
    if (!song || !song._id) continue;

    try {
      // Save song metadata
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORES.songs, "readwrite");
        const store = tx.objectStore(STORES.songs);
        store.put({ ...song, playlistId: playlist._id });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });

      // Fetch and cache audio blob
      if (song.songURL) {
        const response = await fetch(song.songURL);
        const blob = await response.blob();

        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.audioBlobs, "readwrite");
          const store = tx.objectStore(STORES.audioBlobs);
          store.put({ songId: song._id, blob, mimeType: blob.type });
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
      }

      completed++;
      onProgress(Math.round((completed / songs.length) * 100));
    } catch (err) {
      console.warn(`Failed to cache song ${song._id}:`, err);
      completed++;
      onProgress(Math.round((completed / songs.length) * 100));
    }
  }

  return true;
};

/**
 * Get offline playlist with songs
 */
export const getOfflinePlaylist = async (playlistId) => {
  const db = await openDB();

  // Get playlist
  const playlist = await new Promise((resolve) => {
    const tx = db.transaction(STORES.playlists, "readonly");
    const store = tx.objectStore(STORES.playlists);
    const request = store.get(playlistId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });

  if (!playlist) return null;

  // Get songs for this playlist
  const songs = await new Promise((resolve) => {
    const tx = db.transaction(STORES.songs, "readonly");
    const store = tx.objectStore(STORES.songs);
    const index = store.index("playlistId");
    const request = index.getAll(playlistId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve([]);
  });

  return { ...playlist, songs };
};

/**
 * Get audio blob for a song
 */
export const getOfflineAudio = async (songId) => {
  const db = await openDB();

  return new Promise((resolve) => {
    const tx = db.transaction(STORES.audioBlobs, "readonly");
    const store = tx.objectStore(STORES.audioBlobs);
    const request = store.get(songId);
    request.onsuccess = () => {
      if (request.result) {
        const { blob, mimeType } = request.result;
        resolve(URL.createObjectURL(blob));
      } else {
        resolve(null);
      }
    };
    request.onerror = () => resolve(null);
  });
};

/**
 * Remove playlist from offline storage
 */
export const removeOfflinePlaylist = async (playlistId) => {
  const db = await openDB();

  // Get songs to delete their audio
  const songs = await new Promise((resolve) => {
    const tx = db.transaction(STORES.songs, "readonly");
    const store = tx.objectStore(STORES.songs);
    const index = store.index("playlistId");
    const request = index.getAll(playlistId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve([]);
  });

  // Delete audio blobs
  for (const song of songs) {
    await new Promise((resolve) => {
      const tx = db.transaction(STORES.audioBlobs, "readwrite");
      const store = tx.objectStore(STORES.audioBlobs);
      store.delete(song._id);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  }

  // Delete songs
  await new Promise((resolve) => {
    const tx = db.transaction(STORES.songs, "readwrite");
    const store = tx.objectStore(STORES.songs);
    const index = store.index("playlistId");
    const request = index.openCursor(playlistId);
    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    tx.oncomplete = resolve;
    tx.onerror = resolve;
  });

  // Delete playlist
  await new Promise((resolve) => {
    const tx = db.transaction(STORES.playlists, "readwrite");
    const store = tx.objectStore(STORES.playlists);
    store.delete(playlistId);
    tx.oncomplete = resolve;
    tx.onerror = resolve;
  });

  return true;
};

/**
 * Get all offline playlists
 */
export const getAllOfflinePlaylists = async () => {
  const db = await openDB();

  return new Promise((resolve) => {
    const tx = db.transaction(STORES.playlists, "readonly");
    const store = tx.objectStore(STORES.playlists);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => resolve([]);
  });
};

/**
 * Get offline storage usage
 */
export const getStorageUsage = async () => {
  if ("storage" in navigator && "estimate" in navigator.storage) {
    const { usage, quota } = await navigator.storage.estimate();
    return {
      used: usage,
      total: quota,
      usedMB: Math.round(usage / (1024 * 1024)),
      totalMB: Math.round(quota / (1024 * 1024)),
      percentage: Math.round((usage / quota) * 100),
    };
  }
  return null;
};

/**
 * Check if browser supports offline features
 */
export const supportsOffline = () => {
  return "indexedDB" in window && "serviceWorker" in navigator;
};
