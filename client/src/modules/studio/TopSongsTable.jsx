import usePlayerStore from "@/stores/usePlayerStore";
import { displayArtist } from "@/utils/displayUtils";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

const TopSongsTable = ({ songs }) => {
  const play = usePlayerStore((s) => s.play);

  if (!songs || songs.length === 0) {
    return (
      <div className="w-full h-64 flex flex-col items-center justify-center text-zinc-500">
        <span className="material-symbols-outlined text-4xl mb-2 opacity-50">
          music_off
        </span>
        <p className="text-sm">No songs to display</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="flex items-center justify-between text-[11px] font-bold text-zinc-500 uppercase tracking-wider px-3 pb-2 border-b border-white/6">
        <span>Track</span>
        <div className="flex gap-6 pr-2">
          <span>Plays</span>
          <span>Trend</span>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {songs.map((song, index) => (
          <button
            type="button"
            key={song._id || index}
            onClick={() => play(song, songs, index)}
            className="group w-full text-left flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="font-mono text-xs font-bold text-zinc-500 w-5 text-center group-hover:text-teal-400 transition-colors shrink-0">
                {String(index + 1).padStart(2, "0")}
              </span>
              <img
                src={
                  getOptimizedImageUrl(song.imageURL, { width: 120 }) ||
                  "/logo192.png"
                }
                alt={song.name || "Track artwork"}
                className="w-10 h-10 rounded-xl object-cover bg-surface-card border border-white/8 shrink-0"
                loading="lazy"
              />
              <span className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-white group-hover:text-teal-400 transition-colors truncate">
                  {song.name}
                </span>
                <span className="text-xs text-zinc-400 truncate">
                  {displayArtist(song)}
                </span>
              </span>
            </span>

            <span className="flex items-center gap-6 pr-2 shrink-0 whitespace-nowrap">
              <span className="text-xs text-zinc-300 font-mono tabular-nums font-medium">
                {(song.playCount || 0).toLocaleString()}
              </span>
              <span className="text-emerald-400 flex items-center">
                <span className="material-symbols-outlined text-lg">
                  trending_up
                </span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default TopSongsTable;
