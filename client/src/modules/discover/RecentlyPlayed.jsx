import { useMemo } from "react";
import { usePlayHistory } from "@/hooks/queries";
import useUserStore from "@/stores/useUserStore";
import usePlayerStore from "@/stores/usePlayerStore";
import { SongCardSkeleton } from "@/modules/shared";
import { SongCard } from "@/modules/catalog";

const RecentlyPlayed = () => {
  const user = useUserStore((s) => s.user);
  const play = usePlayerStore((s) => s.play);
  const userId = user?._id;

  const { data: historyData, isLoading } = usePlayHistory(userId, 24, {
    enabled: !!userId,
  });

  const songs = useMemo(() => {
    const raw = Array.isArray(historyData?.data)
      ? historyData.data
      : Array.isArray(historyData)
        ? historyData
        : [];
    const seen = new Set();
    return raw
      .map((item) => item?.song)
      .filter((song) => {
        if (!song || !song._id || seen.has(song._id)) return false;
        seen.add(song._id);
        return true;
      });
  }, [historyData]);

  if (!userId) return null;

  if (isLoading) {
    return (
      <section className="w-full" aria-label="Loading recently played">
        <h2 className="font-display text-2xl font-extrabold text-white mb-4">
          Jump Back In
        </h2>
        <div className="flex overflow-x-auto gap-4 pb-3 scrollbar-hide">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="min-w-40 md:min-w-46">
              <SongCardSkeleton />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (songs.length === 0) return null;

  return (
    <section className="w-full" aria-labelledby="recently-played-heading">
      <div className="flex items-end justify-between mb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
            Recent Spins
          </p>
          <h2
            id="recently-played-heading"
            className="font-display text-2xl md:text-3xl font-extrabold text-white mt-0.5"
          >
            Jump Back In
          </h2>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide snap-x snap-mandatory">
        {songs.slice(0, 12).map((song, idx) => (
          <div key={song._id} className="w-40 sm:w-44 md:w-48 shrink-0 snap-start">
            <SongCard
              data={song}
              index={idx}
              onPlay={() => play(song, songs, idx)}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default RecentlyPlayed;
