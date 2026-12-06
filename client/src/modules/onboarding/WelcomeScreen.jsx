import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import GenreSelection from "./GenreSelection";
import ArtistSelection from "./ArtistSelection";

const slides = [
  {
    id: 1,
    title: "Discover Your Sound",
    subtitle:
      "Stream curated tracks, studio releases, and lossless mixes built around your taste.",
    icon: "music_note",
    accent: "from-amber-500 to-orange-600",
  },
  {
    id: 2,
    title: "Uninterrupted Listening",
    subtitle:
      "Fluid cross-route playback with instant queue control, synced lyrics, and keyboard navigation.",
    icon: "headphones",
    accent: "from-amber-400 to-yellow-600",
  },
  {
    id: 3,
    title: "Personalized For You",
    subtitle:
      "Recommendations tuned directly from your real listening activity and followed artists.",
    icon: "auto_awesome",
    accent: "from-emerald-400 to-teal-600",
  },
];

const WelcomeScreen = ({ onComplete }) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0); // 0-2: slides, 3: genres, 4: artists
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [selectedArtists, setSelectedArtists] = useState([]);

  const isSlideStep = currentStep < 3;
  const totalSteps = 5;

  const handleComplete = () => {
    localStorage.setItem(
      "onboardingPreferences",
      JSON.stringify({
        genres: selectedGenres,
        artists: selectedArtists,
        onboardingCompleted: true,
      }),
    );
    onComplete?.();
    navigate("/");
  };

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  return (
    <div className="min-h-screen w-full bg-[#09090d] text-white flex flex-col justify-between p-6 md:p-10 relative overflow-hidden">
      {/* Studio ambient backdrop */}
      <div className="absolute top-[-15%] right-[-10%] w-[45%] h-[45%] bg-amber-500/10 blur-[140px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-15%] left-[-10%] w-[45%] h-[45%] bg-white/[0.04] blur-[140px] rounded-full pointer-events-none" />

      {/* Brand */}
      <div className="relative z-10 flex items-center justify-between max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <span className="material-symbols-outlined text-[20px]">
              graphic_eq
            </span>
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight">
            Apna Player
          </span>
        </div>
        <button
          type="button"
          onClick={handleComplete}
          className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
        >
          Skip Intro
        </button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex items-center justify-center max-w-5xl mx-auto w-full py-8">
        <AnimatePresence mode="wait">
          {isSlideStep ? (
            <motion.div
              key={slides[currentStep].id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center text-center max-w-xl"
            >
              <div
                className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${slides[currentStep].accent} flex items-center justify-center shadow-2xl mb-8`}
              >
                <span className="material-symbols-outlined text-[#09090d] text-4xl font-bold">
                  {slides[currentStep].icon}
                </span>
              </div>
              <h1 className="font-display text-3xl md:text-5xl font-extrabold tracking-tight mb-4">
                {slides[currentStep].title}
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed">
                {slides[currentStep].subtitle}
              </p>
            </motion.div>
          ) : currentStep === 3 ? (
            <div key="genres" className="w-full">
              <GenreSelection
                embedded
                selected={selectedGenres}
                onChange={setSelectedGenres}
              />
            </div>
          ) : (
            <div key="artists" className="w-full">
              <ArtistSelection
                embedded
                selected={selectedArtists}
                onChange={setSelectedArtists}
              />
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Progress & Controls */}
      <div className="relative z-10 max-w-5xl mx-auto w-full flex flex-col gap-6">
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Step ${i + 1}`}
              onClick={() => setCurrentStep(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === currentStep
                  ? "w-8 bg-amber-500"
                  : i < currentStep
                    ? "w-3 bg-amber-500/40"
                    : "w-3 bg-white/15"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between">
          {currentStep > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">
                chevron_left
              </span>
              Back
            </button>
          ) : (
            <div />
          )}

          <motion.button
            type="button"
            onClick={handleNext}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 px-7 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-[#09090d] font-bold text-sm shadow-lg shadow-amber-500/20 transition-colors"
          >
            {currentStep === totalSteps - 1 ? "Start Listening" : "Continue"}
            <span className="material-symbols-outlined text-[18px]">
              chevron_right
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default WelcomeScreen;
