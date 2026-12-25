import { motion } from "framer-motion";
import { displayArtist } from "@/utils/displayUtils";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

const BAR_HEIGHTS = [0.45, 0.9, 0.65, 1, 0.55];

const LyricsView = ({ song, compact = false }) => {
  const rawLyrics = typeof song?.lyrics === "string" ? song.lyrics.trim() : "";
  const lines = rawLyrics ? rawLyrics.split(/\r?\n/) : [];

  if (lines.length > 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="h-full w-full overflow-y-auto custom-scrollbar pr-1 py-2"
      >
        <div
          className={
            compact ? "space-y-2.5 text-left" : "space-y-3.5 text-left max-w-xl"
          }
        >
          {lines.map((line, idx) =>
            line.trim() ? (
              <p
                key={idx}
                className={
                  compact
                    ? "text-sm font-medium text-zinc-200 leading-relaxed"
                    : "text-base md:text-xl font-semibold text-zinc-100 leading-relaxed tracking-tight"
                }
              >
                {line}
              </p>
            ) : (
              <div key={idx} className="h-3" aria-hidden="true" />
            ),
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="h-full w-full flex flex-col items-center justify-center text-center gap-5 px-4 py-8"
    >
      {!compact && (
        <div className="w-20 h-20 rounded-[22px] overflow-hidden shadow-2xl border border-white/12 bg-surface-card">
          <img
            src={getOptimizedImageUrl(song?.imageURL, { width: 200 })}
            alt={song?.name || "Track artwork"}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="space-y-1">
        <h3 className="text-base font-bold text-white">{song?.name}</h3>
        <p className="text-xs text-zinc-400">{displayArtist(song)}</p>
      </div>

      <div className="flex flex-col items-center gap-2 max-w-xs">
        <div className="w-11 h-11 rounded-full bg-surface-card border border-white/8 flex items-center justify-center">
          <span className="material-symbols-outlined text-xl text-zinc-500">
            lyrics
          </span>
        </div>
        <p className="text-xs font-medium text-zinc-400">
          No lyrics saved for this track
        </p>
      </div>

      <div className="flex items-end gap-1.5 h-6" aria-hidden="true">
        {BAR_HEIGHTS.map((ratio, i) => (
          <div
            key={i}
            className={`w-1 bg-teal-400/55 rounded-full origin-bottom ${
              i % 3 === 0
                ? "animate-eq-1"
                : i % 3 === 1
                  ? "animate-eq-2"
                  : "animate-eq-3"
            }`}
            style={{ height: `${Math.round(ratio * 100)}%` }}
          />
        ))}
      </div>
    </motion.div>
  );
};

export default LyricsView;
