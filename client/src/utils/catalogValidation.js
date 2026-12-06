/**
 * Shared client-side validation and normalization rules for
 * Song, Artist, and Album Add & Edit forms.
 */
import { GENRES } from "../constants/musicData";

const GENRE_LABEL_MAP = GENRES.reduce((acc, g) => {
  acc[g.id.toLowerCase()] = g.name;
  return acc;
}, {});

export const formatGenreLabel = (genre) => {
  const clean = String(genre || "").trim();
  if (!clean) return "";
  const preset = GENRE_LABEL_MAP[clean.toLowerCase()];
  if (preset) return preset;
  return clean.replace(/\b\w/g, (ch) => ch.toUpperCase());
};

export const normalizeGenresList = (input) => {
  const items = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(",")
      : [];
  const seen = new Set();
  const out = [];
  for (const raw of items) {
    const clean = String(raw || "").trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
};

export const LANGUAGE_OPTIONS = [
  { value: "english", label: "English" },
  { value: "hindi", label: "Hindi" },
  { value: "punjabi", label: "Punjabi" },
  { value: "tamil", label: "Tamil" },
  { value: "malyalam", label: "Malayalam" },
  { value: "telugu", label: "Telugu" },
];

export const normalizeStringArray = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .map((item) =>
        typeof item === "object" && item !== null ? item.name || "" : String(item),
      )
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

export const formatDuration = (seconds) => {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const detectAudioDurationFromUrl = (url) =>
  new Promise((resolve) => {
    if (!url || typeof Audio === "undefined") {
      resolve(null);
      return;
    }
    const audio = new Audio();
    const cleanup = () => {
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("error", onError);
      audio.src = "";
    };
    const onLoaded = () => {
      const secs =
        audio.duration && Number.isFinite(audio.duration)
          ? Math.round(audio.duration)
          : null;
      cleanup();
      resolve(secs);
    };
    const onError = () => {
      cleanup();
      resolve(null);
    };
    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("error", onError);
    audio.src = url;
  });

export const validateSongForm = ({
  name,
  imageURL,
  songURL,
  artists,
  artist,
  genres,
}) => {
  const trimmedName = String(name || "").trim();
  if (!trimmedName) return "Song title is required";
  if (trimmedName.length > 200) return "Song title must be under 200 characters";

  const hasArtistIds = Array.isArray(artists) && artists.length > 0;
  const hasArtistNames = normalizeStringArray(artist).length > 0;
  if (!hasArtistIds && !hasArtistNames) {
    return "Select at least one artist";
  }

  const normalizedGenres = normalizeGenresList(genres);
  if (normalizedGenres.length === 0) {
    return "Select at least one genre";
  }

  if (!songURL) return "Audio file is required";
  if (!imageURL) return "Cover artwork is required";
  return null;
};

export const validateArtistForm = ({ name, imageURL, description }) => {
  const trimmedName = String(name || "").trim();
  if (!trimmedName) return "Artist name is required";
  if (trimmedName.length > 200) return "Artist name must be under 200 characters";
  if (!imageURL) return "Artist profile image is required";
  if (description && String(description).length > 2000) {
    return "Bio must be 2000 characters or less";
  }
  return null;
};

export const validateAlbumForm = ({ name, imageURL, releaseYear, description }) => {
  const trimmedName = String(name || "").trim();
  if (!trimmedName) return "Album name is required";
  if (trimmedName.length > 200) return "Album name must be under 200 characters";
  if (!imageURL) return "Album cover image is required";
  if (releaseYear !== undefined && releaseYear !== null && releaseYear !== "") {
    const num = Number(releaseYear);
    if (!Number.isInteger(num) || num < 1900 || num > 2100) {
      return "Release year must be between 1900 and 2100";
    }
  }
  if (description && String(description).length > 2000) {
    return "Description must be 2000 characters or less";
  }
  return null;
};
