import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import useUserStore from "@/stores/useUserStore";

const genres = [
  {
    id: "pop",
    name: "Pop",
    image:
      "https://images.unsplash.com/photo-1514525253440-b393452e8d26?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "techno",
    name: "Techno",
    image:
      "https://images.unsplash.com/photo-1571266028243-3716f02d2d2e?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "indie",
    name: "Indie",
    image:
      "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "jazz",
    name: "Jazz",
    image:
      "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "hiphop",
    name: "Hip-Hop",
    image:
      "https://images.unsplash.com/photo-1619983081563-430f63602796?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "rnb",
    name: "R&B",
    image:
      "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "rock",
    name: "Rock",
    image:
      "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "classical",
    name: "Classical",
    image:
      "https://images.unsplash.com/photo-1507838153414-b4b713384ebd?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "metal",
    name: "Metal",
    image:
      "https://images.unsplash.com/photo-1588693244243-9823f66c04f9?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "country",
    name: "Country",
    image:
      "https://images.unsplash.com/photo-1549421263-6064833b071b?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "electronic",
    name: "Electronic",
    image:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=60",
  },
  {
    id: "soul",
    name: "Soul",
    image:
      "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=500&auto=format&fit=crop&q=60",
  },
];

const GenreSelection = ({
  embedded = false,
  selected: controlledSelected,
  onChange,
}) => {
  const navigate = useNavigate();
  const setSelectedGenres = useUserStore((state) => state.setSelectedGenres);
  const [localSelected, setLocalSelected] = useState([]);

  const selected = controlledSelected ?? localSelected;

  const toggleGenre = (genreId) => {
    const next = selected.includes(genreId)
      ? selected.filter((id) => id !== genreId)
      : [...selected, genreId];
    if (onChange) {
      onChange(next);
    } else {
      setLocalSelected(next);
    }
  };

  const handleNext = () => {
    setSelectedGenres(selected);
    navigate("/onboarding/artists");
  };

  const canProceed = selected.length >= 3;

  return (
    <div
      className={
        embedded
          ? "w-full text-white"
          : "min-h-screen w-full bg-black text-white flex flex-col p-6 md:p-12 pb-28 relative overflow-y-auto"
      }
    >
      <div className="max-w-5xl mx-auto w-full mb-8">
        {!embedded && (
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400">
                <span className="material-symbols-outlined text-sm">
                  graphic_eq
                </span>
              </div>
              <span className="font-display font-bold tracking-wide">
                Apna Player
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
              <span>Step 1 of 2</span>
              <div className="w-28 h-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full w-1/2 bg-teal-500 rounded-full" />
              </div>
            </div>
          </div>
        )}

        <h1 className="font-display text-3xl md:text-4xl font-extrabold mb-2">
          What&apos;s your vibe?
        </h1>
        <p className="text-zinc-400 text-sm md:text-base">
          Select at least 3 genres to personalize your home feed.
        </p>
      </div>

      <div className="max-w-5xl mx-auto w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {genres.map((genre) => {
          const isSelected = selected.includes(genre.id);
          return (
            <motion.button
              type="button"
              key={genre.id}
              onClick={() => toggleGenre(genre.id)}
              whileTap={{ scale: 0.97 }}
              className="relative aspect-4/3 rounded-2xl overflow-hidden group text-left border transition-all"
              style={{
                borderColor: isSelected
                  ? "#14b8a6"
                  : "rgba(255, 255, 255, 0.08)",
              }}
            >
              <img
                src={genre.image}
                alt={genre.name}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent" />
              <div className="absolute inset-0 p-4 flex items-end justify-between">
                <span className="text-base font-bold text-white">
                  {genre.name}
                </span>
                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-teal-500 text-black flex items-center justify-center shadow-lg">
                    <span className="material-symbols-outlined text-sm font-bold">
                      check
                    </span>
                  </div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {!embedded && (
        <div className="fixed bottom-0 left-0 right-0 p-6 z-40 bg-linear-to-t from-black via-black/92 to-transparent">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="text-sm text-zinc-400 hover:text-white font-medium transition-colors"
            >
              Skip for now
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={!canProceed}
              className={`px-7 py-3 rounded-full font-bold text-sm transition-all flex items-center gap-2 ${
                canProceed
                  ? "bg-teal-500 hover:bg-teal-400 text-black shadow-[0_6px_24px_rgba(20,184,166,0.3)] cursor-pointer"
                  : "bg-surface-card text-zinc-500 border border-white/8 cursor-not-allowed"
              }`}
            >
              Next Step
              <span className="material-symbols-outlined text-[18px]">
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenreSelection;
