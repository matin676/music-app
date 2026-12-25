/**
 * Safely extract ordered artist entries ({ _id, name, verified }) from a song
 * or raw artist field (supports `song.artists`, `song.artist`, string, object, or array).
 */
export const getSongArtists = (input) => {
  if (!input) return [];

  // Accept whole song object
  if (
    typeof input === "object" &&
    !Array.isArray(input) &&
    (Array.isArray(input.artists) || input.artist !== undefined)
  ) {
    if (Array.isArray(input.artists) && input.artists.length > 0) {
      const fromRefs = input.artists
        .map((a, idx) => {
          if (typeof a === "object" && a !== null && a.name) {
            return {
              _id: a._id || null,
              name: a.name,
              verified: Boolean(a.verified),
            };
          }
          const fallbackName = Array.isArray(input.artist)
            ? input.artist[idx]
            : null;
          return fallbackName
            ? {
                _id: typeof a === "string" ? a : null,
                name: fallbackName,
                verified: false,
              }
            : null;
        })
        .filter(Boolean);
      if (fromRefs.length > 0) return fromRefs;
    }
    return getSongArtists(input.artist);
  }

  if (Array.isArray(input)) {
    return input
      .map((a) => {
        if (typeof a === "object" && a !== null) {
          return a.name
            ? {
                _id: a._id || null,
                name: a.name,
                verified: Boolean(a.verified),
              }
            : null;
        }
        const name = String(a || "").trim();
        return name ? { _id: null, name, verified: false } : null;
      })
      .filter(Boolean);
  }

  if (typeof input === "object" && input !== null) {
    return input.name
      ? [
          {
            _id: input._id || null,
            name: input.name,
            verified: Boolean(input.verified),
          },
        ]
      : [];
  }

  return String(input)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => ({ _id: null, name, verified: false }));
};

/**
 * Safely display artist name(s) - handles string, object {name}, arrays, or full song object.
 * @param {string|object|Array} artist
 * @returns {string}
 */
export const displayArtist = (artist) => {
  const list = getSongArtists(artist);
  if (list.length === 0) return "Unknown Artist";
  return list.map((a) => a.name).join(", ");
};

/**
 * Safely extract normalized genres array from a song (`genres` with `category` fallback).
 */
export const getSongGenres = (song) => {
  if (!song) return [];
  const raw =
    Array.isArray(song.genres) && song.genres.length > 0
      ? song.genres
      : Array.isArray(song.category)
        ? song.category
        : typeof song.category === "string"
          ? song.category.split(",")
          : [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const clean = String(item || "").trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
};

const OBJECT_ID_REGEX = /^[0-9a-f]{24}$/i;

/**
 * Safely display album name - handles string and object {name}, never leaking raw ObjectIds.
 * @param {string|object} album
 * @param {string} fallback
 * @returns {string}
 */
export const displayAlbum = (album, fallback = "-") => {
  if (!album) return fallback;
  if (typeof album === "object" && album !== null) {
    return album.name || fallback;
  }
  const str = String(album).trim();
  if (!str || OBJECT_ID_REGEX.test(str)) return fallback;
  return str;
};
