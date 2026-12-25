import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { GENRES, GENRE_IMAGES } from "@/constants/musicData";

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect fill='%231e1b24' width='400' height='400'/%3E%3Ctext fill='%23ab9cba' font-family='sans-serif' font-size='16' text-anchor='middle' x='200' y='200'%3EGenre%3C/text%3E%3C/svg%3E";

const genres = GENRES.map((g) => ({
  ...g,
  image: GENRE_IMAGES[g.id] || PLACEHOLDER_IMAGE,
}));

const GenreGrid = () => {
  const navigate = useNavigate();
  const [imageErrors, setImageErrors] = useState({});

  const handleGenreClick = useCallback(
    (genreId) => navigate(`/browse?genre=${genreId}`),
    [navigate],
  );

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-5">
      {genres.map((genre) => (
        <motion.div
          key={genre.id}
          className="group relative aspect-square rounded-[24px] overflow-hidden cursor-pointer border border-white/8 hover:border-teal-500/40 bg-surface-low transition-colors duration-300"
          onClick={() => handleGenreClick(genre.id)}
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.97 }}
        >
          <img
            src={imageErrors[genre.id] ? PLACEHOLDER_IMAGE : genre.image}
            alt={genre.name}
            loading="lazy"
            onError={() =>
              setImageErrors((prev) => ({ ...prev, [genre.id]: true }))
            }
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25 to-transparent" />
          <div className="absolute bottom-0 left-0 p-4 w-full">
            <h3 className="text-white text-lg font-bold tracking-wide group-hover:text-teal-300 transition-colors">
              {genre.name}
            </h3>
            <div className="h-0.5 w-8 bg-teal-400 mt-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default GenreGrid;
