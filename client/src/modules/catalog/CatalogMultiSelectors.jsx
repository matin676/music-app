import { useMemo, useState } from "react";
import { GENRES } from "@/constants/musicData";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import {
  formatGenreLabel,
  normalizeGenresList,
} from "@/utils/catalogValidation";

/**
 * Multi-Artist Selector shared between Add Song and Edit Song forms.
 * Maintains ordered Artist ObjectIds with searchable dropdown and removable chips.
 */
export const MultiArtistSelector = ({
  allArtists = [],
  selectedIds = [],
  onChange,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const artistMap = useMemo(() => {
    const map = new Map();
    for (const artist of allArtists) {
      if (artist?._id) map.set(artist._id, artist);
    }
    return map;
  }, [allArtists]);

  const selectedArtists = useMemo(
    () => selectedIds.map((id) => artistMap.get(id)).filter(Boolean),
    [selectedIds, artistMap],
  );

  const filteredArtists = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return allArtists.filter((a) => {
      if (!a?.name) return false;
      if (!term) return true;
      return a.name.toLowerCase().includes(term);
    });
  }, [allArtists, searchTerm]);

  const toggleArtist = (id) => {
    if (!id) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((existing) => existing !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
          Artists * ({selectedIds.length} selected)
        </label>
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors"
        >
          {isOpen ? "Hide list" : "+ Select artists"}
        </button>
      </div>

      {/* Selected Artist Chips */}
      {selectedArtists.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedArtists.map((artist, idx) => (
            <span
              key={artist._id}
              className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-sm text-white"
            >
              {artist.imageURL ? (
                <img
                  src={getOptimizedImageUrl(artist.imageURL, { width: 64 })}
                  alt={artist.name}
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px]">
                  <span className="material-symbols-outlined text-xs">
                    person
                  </span>
                </span>
              )}
              <span className="font-medium truncate max-w-40">
                {artist.name}
              </span>
              {idx === 0 && (
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">
                  Primary
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleArtist(artist._id)}
                aria-label={`Remove ${artist.name}`}
                className="w-4 h-4 rounded-full hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-colors"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Searchable Multi-Select Panel */}
      <div className="relative">
        <div className="flex items-center bg-[#0d0d14] border border-white/[0.08] rounded-xl px-3 focus-within:border-amber-500/60 focus-within:ring-1 focus-within:ring-amber-500/30 transition-colors">
          <span className="material-symbols-outlined text-zinc-500 text-lg mr-2">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsOpen(true);
            }}
            placeholder="Search and select one or more artists..."
            aria-label="Search catalog artists"
            className="w-full py-2.5 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear artist search"
              className="text-zinc-400 hover:text-white p-1 transition-colors"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          )}
        </div>

        {isOpen && (
          <div className="mt-1.5 max-h-48 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#161621] p-1.5 shadow-xl space-y-0.5 custom-scrollbar">
            {filteredArtists.length === 0 ? (
              <p className="text-xs text-zinc-400 px-3 py-2 text-center">
                No matching artists found
              </p>
            ) : (
              filteredArtists.map((artist) => {
                const isSelected = selectedIds.includes(artist._id);
                return (
                  <button
                    key={artist._id}
                    type="button"
                    onClick={() => toggleArtist(artist._id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                      isSelected
                        ? "bg-amber-500/15 text-white border border-amber-500/25"
                        : "hover:bg-white/[0.06] text-zinc-200 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {artist.imageURL ? (
                        <img
                          src={getOptimizedImageUrl(artist.imageURL, {
                            width: 64,
                          })}
                          alt={artist.name}
                          className="w-7 h-7 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span className="w-7 h-7 rounded-full bg-white/10 shrink-0" />
                      )}
                      <span className="truncate font-medium">{artist.name}</span>
                      {artist.verified && (
                        <span className="material-symbols-outlined filled text-amber-400 text-[15px] shrink-0">
                          verified
                        </span>
                      )}
                    </div>
                    <span
                      className={`material-symbols-outlined text-lg shrink-0 ${
                        isSelected ? "text-amber-400" : "text-zinc-500"
                      }`}
                    >
                      {isSelected ? "check_circle" : "add_circle_outline"}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Multi-Genre Selector shared between Add Song and Edit Song forms.
 * Supports multi-select preset genres + adding custom genres cleanly.
 */
export const MultiGenreSelector = ({ selectedGenres = [], onChange }) => {
  const [customInput, setCustomInput] = useState("");
  const normalizedSelected = useMemo(
    () => normalizeGenresList(selectedGenres),
    [selectedGenres],
  );

  const toggleGenre = (genreId) => {
    const clean = String(genreId || "").trim().toLowerCase();
    if (!clean) return;
    if (normalizedSelected.includes(clean)) {
      onChange(normalizedSelected.filter((g) => g !== clean));
    } else {
      onChange([...normalizedSelected, clean]);
    }
  };

  const addCustomGenre = () => {
    const clean = customInput.trim().toLowerCase();
    if (!clean) return;
    if (!normalizedSelected.includes(clean)) {
      onChange([...normalizedSelected, clean]);
    }
    setCustomInput("");
  };

  const customTags = normalizedSelected.filter(
    (g) => !GENRES.some((preset) => preset.id.toLowerCase() === g),
  );

  return (
    <div className="flex flex-col gap-2.5">
      <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
        Genres * ({normalizedSelected.length} selected)
      </label>

      {/* Preset Genre Chips */}
      <div className="flex flex-wrap gap-2">
        {GENRES.map((genre) => {
          const isSelected = normalizedSelected.includes(genre.id.toLowerCase());
          return (
            <button
              key={genre.id}
              type="button"
              onClick={() => toggleGenre(genre.id)}
              aria-pressed={isSelected}
              className={`px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-all border ${
                isSelected
                  ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-sm"
                  : "bg-[#0d0d14] text-zinc-300 border-white/[0.08] hover:border-white/25 hover:text-white"
              }`}
            >
              {genre.name}
            </button>
          );
        })}

        {/* Custom Genre Chips */}
        {customTags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold bg-amber-500 text-zinc-950"
          >
            <span>{formatGenreLabel(tag)}</span>
            <button
              type="button"
              onClick={() => toggleGenre(tag)}
              aria-label={`Remove genre ${tag}`}
              className="hover:opacity-75 flex items-center"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </span>
        ))}
      </div>

      {/* Add Custom Genre Input */}
      <div className="flex gap-2">
        <input
          type="text"
          maxLength={60}
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustomGenre();
            }
          }}
          placeholder="Add custom genre (e.g. Synthwave, Lo-Fi)"
          aria-label="Custom genre"
          className="flex-1 bg-[#0d0d14] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-colors"
        />
        <button
          type="button"
          onClick={addCustomGenre}
          disabled={!customInput.trim()}
          className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.08] disabled:opacity-40 text-sm font-semibold text-white transition-colors"
        >
          Add
        </button>
      </div>
    </div>
  );
};
