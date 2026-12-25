import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useUserStore from "@/stores/useUserStore";
import { useArtists } from "@/hooks/queries/useArtistsQuery";
import { usersApi } from "@/services/api";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

const ArtistSelection = ({
  embedded = false,
  selected: controlledSelected,
  onChange,
}) => {
  const navigate = useNavigate();
  const { user, selectedGenres, setSelectedArtists, updateUser } =
    useUserStore();
  const { data: artists = [], isLoading } = useArtists();
  const [localSelected, setLocalSelected] = useState([]);

  const selected = controlledSelected ?? localSelected;

  const toggleArtist = (artistId) => {
    const next = selected.includes(artistId)
      ? selected.filter((id) => id !== artistId)
      : [...selected, artistId];
    if (onChange) {
      onChange(next);
    } else {
      setLocalSelected(next);
    }
  };

  const handleFinish = async () => {
    if (selected.length < 3) return;
    setSelectedArtists(selected);

    const loadingToast = toast.loading("Setting up your profile...");
    try {
      const updates = {
        preferences: {
          genres: selectedGenres,
          theme: "dark",
        },
        followedArtists: selected,
        onboardingCompleted: true,
      };

      if (user?._id) {
        await usersApi.updateProfile(user._id, updates);
        updateUser(updates);
      }

      toast.success("All set! Welcome to Apna Player", { id: loadingToast });
      navigate("/");
    } catch {
      toast.error("Failed to save profile", { id: loadingToast });
      navigate("/");
    }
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
              <span>Step 2 of 2</span>
              <div className="w-28 h-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full w-full bg-teal-500 rounded-full" />
              </div>
            </div>
          </div>
        )}

        <h1 className="font-display text-3xl md:text-4xl font-extrabold mb-2">
          Pick your favorite artists
        </h1>
        <p className="text-zinc-400 text-sm md:text-base">
          Select at least 3 artists to follow.
        </p>
      </div>

      <div className="max-w-5xl mx-auto w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        {isLoading
          ? [...Array(10)].map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-full bg-white/6 animate-pulse"
              />
            ))
          : artists.map((artist) => {
              const isSelected = selected.includes(artist._id);
              return (
                <motion.button
                  type="button"
                  key={artist._id}
                  className="flex flex-col items-center gap-3 group"
                  onClick={() => toggleArtist(artist._id)}
                  whileTap={{ scale: 0.96 }}
                >
                  <div
                    className={`relative w-full aspect-square rounded-full overflow-hidden border-2 transition-all duration-300 ${
                      isSelected
                        ? "border-teal-500 shadow-lg shadow-teal-500/20"
                        : "border-white/10 group-hover:border-white/30"
                    }`}
                  >
                    <img
                      src={
                        getOptimizedImageUrl(artist.imageURL, { width: 320 }) ||
                        "/logo512.png"
                      }
                      alt={artist.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 bg-teal-500/35 flex items-center justify-center backdrop-blur-[2px]">
                        <span className="material-symbols-outlined text-black bg-teal-400 rounded-full p-1.5 text-2xl font-bold">
                          check
                        </span>
                      </div>
                    )}
                  </div>
                  <span
                    className={`text-sm font-semibold text-center truncate w-full ${
                      isSelected
                        ? "text-teal-400"
                        : "text-zinc-300 group-hover:text-white"
                    }`}
                  >
                    {artist.name}
                  </span>
                </motion.button>
              );
            })}
      </div>

      {!embedded && (
        <div className="fixed bottom-0 left-0 right-0 p-6 z-40 bg-linear-to-t from-black via-black/92 to-transparent">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate("/onboarding/genres")}
              className="text-sm text-zinc-400 hover:text-white font-medium transition-colors"
            >
              Back
            </button>

            <button
              type="button"
              onClick={handleFinish}
              disabled={!canProceed}
              className={`px-7 py-3 rounded-full font-bold text-sm transition-all flex items-center gap-2 ${
                canProceed
                  ? "bg-teal-500 hover:bg-teal-400 text-black shadow-[0_6px_24px_rgba(20,184,166,0.3)] cursor-pointer"
                  : "bg-surface-card text-zinc-500 border border-white/8 cursor-not-allowed"
              }`}
            >
              Finish
              <span className="material-symbols-outlined text-[18px]">
                check
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArtistSelection;
