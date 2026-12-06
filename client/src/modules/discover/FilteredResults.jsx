import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useSongs } from "@/hooks/queries";
import usePlayerStore from "@/stores/usePlayerStore";
import { SongCard } from "@/modules/catalog";
import { GENRES, MOODS } from "@/constants/musicData";

const genreLabels = GENRES.reduce((acc, g) => ({ ...acc, [g.id]: g.name }), {});
const moodLabels = MOODS.reduce((acc, m) => ({ ...acc, [m.id]: m.name }), {});
const moodIcons = MOODS.reduce((acc, m) => ({ ...acc, [m.id]: m.icon }), {});
const moodColors = MOODS.reduce((acc, m) => ({ ...acc, [m.id]: m.color }), {});

const FilteredResults = ({ genre, mood }) => {
  const navigate = useNavigate();
  const play = usePlayerStore((s) => s.play);
  const [selectedGenres, setSelectedGenres] = useState(() =>
    genre ? [genre.toLowerCase()] : [],
  );
  const [genreMatch, setGenreMatch] = useState("any");

  useEffect(() => {
    setSelectedGenres(genre ? [genre.toLowerCase()] : []);
  }, [genre]);

  const toggleGenreFilter = (id) => {
    const clean = id.toLowerCase();
    setSelectedGenres((prev) => {
      if (prev.includes(clean)) {
        return prev.length > 1 ? prev.filter((g) => g !== clean) : prev;
      }
      return [...prev, clean];
    });
  };

  const params = useMemo(() => {
    const p = { limit: 50, isPublic: true };
    if (genre && selectedGenres.length > 0) {
      p.genres = selectedGenres.join(",");
      p.genreMatch = genreMatch;
    } else if (genre) {
      p.genre = genre;
    }
    if (mood) p.mood = mood;
    return p;
  }, [genre, mood, selectedGenres, genreMatch]);

  const { data: songs = [], isLoading, isError } = useSongs(params);

  const label = genre
    ? selectedGenres.map((g) => genreLabels[g] || g).join(" + ")
    : moodLabels[mood] || mood;

  const subtitle = genre ? "Genre Mix" : "Mood Session";
  const icon = mood ? moodIcons[mood] || "music_note" : "library_music";
  const accentColor = mood ? moodColors[mood] || "#f59e0b" : "#f59e0b";

  const handlePlayAll = () => {
    if (songs.length > 0) play(songs[0], songs, 0);
  };

  return (
    <motion.div
      className="flex flex-col gap-6 pb-12"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate("/browse")}
          className="w-10 h-10 rounded-xl bg-white/6 hover:bg-white/12 flex items-center justify-center text-zinc-300 hover:text-white transition-colors shrink-0"
          aria-label="Back to Explore"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>

        <div
          className="w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 border border-white/10"
          style={{ backgroundColor: `${accentColor}22` }}
        >
          <span
            className="material-symbols-outlined text-2xl"
            style={{ color: accentColor }}
          >
            {icon}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
            {subtitle}
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white truncate">
            {label}
          </h1>
        </div>

        {songs.length > 0 && (
          <button
            type="button"
            onClick={handlePlayAll}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm transition-colors shadow-lg shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined filled text-lg">
              play_arrow
            </span>
            <span className="hidden sm:inline">Play All</span>
          </button>
        )}
      </div>

      {genre && (
        <div className="flex flex-col gap-3 bg-[#14141d] border border-white/8 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
              Combine Genres
            </span>
            {selectedGenres.length > 1 && (
              <div className="inline-flex rounded-xl bg-white/6 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setGenreMatch("any")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                    genreMatch === "any"
                      ? "bg-amber-500 text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Match Any
                </button>
                <button
                  type="button"
                  onClick={() => setGenreMatch("all")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                    genreMatch === "all"
                      ? "bg-amber-500 text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Match All
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => {
              const active = selectedGenres.includes(g.id.toLowerCase());
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGenreFilter(g.id)}
                  aria-pressed={active}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                    active
                      ? "bg-amber-500 text-zinc-950 border-amber-400"
                      : "bg-white/[0.04] text-zinc-300 border-white/10 hover:text-white hover:border-white/25"
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!isLoading && (
        <p className="text-xs font-mono text-zinc-400">
          {songs.length} {songs.length === 1 ? "track" : "tracks"} found
        </p>
      )}

      {isLoading && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2.5 p-3 animate-pulse">
              <div className="w-full aspect-square rounded-xl bg-white/5" />
              <div className="h-4 w-3/4 rounded bg-white/5" />
              <div className="h-3 w-1/2 rounded bg-white/5" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <span className="material-symbols-outlined text-5xl text-red-400/70 mb-3">
            error
          </span>
          <h3 className="text-lg font-bold text-white mb-1">
            Unable to load tracks
          </h3>
          <button
            type="button"
            onClick={() => navigate("/browse")}
            className="mt-4 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium"
          >
            Back to Explore
          </button>
        </div>
      )}

      {!isLoading && !isError && songs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl bg-[#14141d] border border-white/8">
          <span className="material-symbols-outlined text-5xl text-zinc-600 mb-3">
            music_off
          </span>
          <h3 className="text-lg font-bold text-white mb-1">No tracks found</h3>
          <p className="text-zinc-400 text-sm mb-5">
            No published tracks match these filters yet.
          </p>
          <button
            type="button"
            onClick={() => navigate("/browse")}
            className="px-4 py-2 rounded-xl bg-amber-500 text-zinc-950 text-sm font-bold"
          >
            Explore All Categories
          </button>
        </div>
      )}

      {!isLoading && !isError && songs.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {songs.map((song, index) => (
            <SongCard
              key={song._id}
              data={song}
              index={index}
              type="song"
              onPlay={() => play(song, songs, index)}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default FilteredResults;
