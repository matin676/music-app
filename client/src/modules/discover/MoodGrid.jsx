import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MOODS, MOOD_IMAGES } from "@/constants/musicData";

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200'%3E%3Crect fill='%231e1b24' width='400' height='200'/%3E%3Ctext fill='%23ab9cba' font-family='sans-serif' font-size='14' text-anchor='middle' x='200' y='100'%3EMood%3C/text%3E%3C/svg%3E";

const moods = MOODS.map((m) => ({
  ...m,
  image: MOOD_IMAGES[m.id] || PLACEHOLDER_IMAGE,
}));

const MoodGrid = () => {
  const navigate = useNavigate();
  const [imageErrors, setImageErrors] = useState({});

  const handleMoodClick = useCallback(
    (moodId) => navigate(`/browse?mood=${moodId}`),
    [navigate],
  );

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
      {moods.map((mood) => (
        <motion.div
          key={mood.id}
          className="group relative h-32 md:h-40 rounded-[24px] overflow-hidden cursor-pointer border border-white/8 hover:border-white/20 bg-surface-low transition-colors duration-300"
          onClick={() => handleMoodClick(mood.id)}
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.97 }}
        >
          <img
            src={imageErrors[mood.id] ? PLACEHOLDER_IMAGE : mood.image}
            alt={mood.name}
            loading="lazy"
            onError={() =>
              setImageErrors((prev) => ({ ...prev, [mood.id]: true }))
            }
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-linear-to-br from-black/75 via-black/40 to-transparent" />
          <div
            className="absolute inset-0 mix-blend-overlay opacity-40 group-hover:opacity-60 transition-opacity duration-300"
            style={{ backgroundColor: mood.color }}
          />
          <div className="absolute top-0 left-0 p-4 md:p-5 w-full">
            <span
              className="material-symbols-outlined text-lg md:text-xl mb-1.5 block"
              style={{ color: mood.color }}
            >
              {mood.icon}
            </span>
            <h3 className="text-white text-lg md:text-xl font-bold tracking-tight">
              {mood.name}
            </h3>
            <div className="h-0.5 w-6 bg-white/60 mt-2 rounded-full group-hover:w-10 transition-all duration-300" />
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default MoodGrid;
