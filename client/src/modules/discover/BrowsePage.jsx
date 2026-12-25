import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { PageTransition, SEO } from "@/modules/shared";
import GenreGrid from "./GenreGrid";
import MoodGrid from "./MoodGrid";
import SearchResults from "./SearchResults";
import FilteredResults from "./FilteredResults";

const BrowsePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const inputRef = useRef(null);

  const query = searchParams.get("q") || "";
  const genre = searchParams.get("genre") || "";
  const mood = searchParams.get("mood") || "";

  const [inputValue, setInputValue] = useState(query);
  const debounceRef = useRef(null);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem("recentSearches");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleInputChange = useCallback(
    (value) => {
      setInputValue(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);

      debounceRef.current = setTimeout(() => {
        const trimmed = value.trim();
        if (trimmed) {
          setSearchParams({ q: trimmed }, { replace: true });
          setRecentSearches((prev) => {
            const filtered = prev.filter(
              (s) => s.toLowerCase() !== trimmed.toLowerCase(),
            );
            const updated = [trimmed, ...filtered].slice(0, 8);
            try {
              localStorage.setItem("recentSearches", JSON.stringify(updated));
            } catch {
              // ignore storage errors
            }
            return updated;
          });
        } else {
          setSearchParams({}, { replace: true });
        }
      }, 260);
    },
    [setSearchParams],
  );

  const clearSearch = () => {
    setInputValue("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchParams({}, { replace: true });
    inputRef.current?.focus();
  };

  const handleRecentClick = (term) => {
    setInputValue(term);
    setSearchParams({ q: term }, { replace: true });
  };

  const removeRecentSearch = (term, e) => {
    e.stopPropagation();
    const updated = recentSearches.filter((s) => s !== term);
    setRecentSearches(updated);
    localStorage.setItem("recentSearches", JSON.stringify(updated));
  };

  const clearAllRecent = () => {
    setRecentSearches([]);
    localStorage.removeItem("recentSearches");
  };

  const isFiltered = Boolean(genre || mood);
  const isSearching = Boolean(query);
  const isDefault = !isFiltered && !isSearching;

  const seoTitle = query
    ? `Search: ${query}`
    : genre
      ? `${genre} Music`
      : mood
        ? `${mood} Vibes`
        : "Explore Genres & Search";

  return (
    <PageTransition>
      <SEO
        title={seoTitle}
        description="Search tracks, artists, and albums, or explore music by genre and mood on Apna Player."
        canonicalPath="/browse"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-6 md:py-8">
        <div className="relative group mb-6">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-zinc-400 group-focus-within:text-teal-400 transition-colors text-xl">
            search
          </span>
          <input
            ref={inputRef}
            type="search"
            value={inputValue}
            placeholder="Search by title, artist, genre, or language..."
            aria-label="Search songs, artists, albums"
            className="w-full h-12 md:h-13 pl-12 pr-12 bg-surface-low border border-white/10 rounded-full text-white placeholder-zinc-500 focus:outline-none focus:bg-surface-card focus:border-teal-500/60 transition-all text-sm md:text-base font-medium"
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") clearSearch();
            }}
          />
          {inputValue && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface-high hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
              aria-label="Clear search"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          )}
        </div>

        {isDefault && recentSearches.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-zinc-400 text-xs font-bold uppercase tracking-widest">
                Recent Searches
              </h2>
              <button
                type="button"
                className="text-xs text-zinc-500 hover:text-teal-300 transition-colors font-semibold"
                onClick={clearAllRecent}
              >
                Clear all
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <div
                  key={term}
                  className="group/pill flex items-center gap-1 pl-3.5 pr-2 py-1.5 rounded-full bg-surface-low hover:bg-surface-card border border-white/8 transition-colors"
                >
                  <button
                    type="button"
                    className="flex items-center gap-1.5 text-xs sm:text-sm text-zinc-200 font-medium cursor-pointer"
                    onClick={() => handleRecentClick(term)}
                  >
                    <span className="material-symbols-outlined text-sm text-zinc-500">
                      history
                    </span>
                    <span>{term}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${term} from recent searches`}
                    className="w-5 h-5 rounded-md hover:bg-white/10 flex items-center justify-center text-zinc-500 hover:text-white transition-colors"
                    onClick={(e) => removeRecentSearch(term, e)}
                  >
                    <span className="material-symbols-outlined text-xs">
                      close
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {isFiltered && (
            <motion.div
              key="filtered"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <FilteredResults genre={genre} mood={mood} />
            </motion.div>
          )}

          {isSearching && !isFiltered && (
            <motion.div
              key="search"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <SearchResults query={query} />
            </motion.div>
          )}

          {isDefault && (
            <motion.div
              key="default"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-12"
            >
              <section aria-labelledby="browse-genres">
                <h1
                  id="browse-genres"
                  className="font-display text-white text-xl md:text-2xl font-extrabold mb-5"
                >
                  Explore Genres
                </h1>
                <GenreGrid />
              </section>

              <section className="pb-6" aria-labelledby="browse-moods">
                <h2
                  id="browse-moods"
                  className="font-display text-white text-xl md:text-2xl font-extrabold mb-5"
                >
                  Moods &amp; Focus
                </h2>
                <MoodGrid />
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
};

export default BrowsePage;
