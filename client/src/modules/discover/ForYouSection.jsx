import { Link } from "react-router-dom";
import { useRecommendations } from "@/hooks/queries";
import useUserStore from "@/stores/useUserStore";
import usePlayerStore from "@/stores/usePlayerStore";
import useUIStore from "@/stores/useUIStore";
import { SongCardSkeleton } from "@/modules/shared";
import { SongCard } from "@/modules/catalog";

const ForYouSection = () => {
  const user = useUserStore((s) => s.user);
  const play = usePlayerStore((state) => state.play);
  const openAuthModal = useUIStore((s) => s.openAuthModal);

  const { data, isLoading, isError } = useRecommendations(12, {
    enabled: !!user?._id,
  });

  if (!user?._id) {
    return (
      <section className="w-full" aria-labelledby="for-you-guest">
        <div className="rounded-2xl bg-[#13131b] border border-white/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-amber-400">
                auto_awesome
              </span>
            </div>
            <div>
              <h2 id="for-you-guest" className="text-base font-bold text-white">
                Personalized Mixes
              </h2>
              <p className="text-xs text-zinc-400">
                Sign in with Google to unlock recommendations tuned to your
                listening taste.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold shrink-0 cursor-pointer transition-colors"
          >
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  const recommendations = data?.recommendations || [];
  const basedOn = data?.basedOn || {};

  if (isLoading) {
    return (
      <section className="w-full" aria-label="Loading recommendations">
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-xl text-amber-400">
            auto_awesome
          </span>
          <h2 className="font-display text-xl md:text-2xl font-extrabold text-white">
            Picked For You
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <SongCardSkeleton key={i} />
          ))}
        </div>
      </section>
    );
  }

  if (isError || recommendations.length === 0) {
    return null;
  }

  return (
    <section className="w-full" aria-labelledby="for-you-heading">
      <div className="flex items-end justify-between mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
            Tailored Rotation
          </p>
          <h2
            id="for-you-heading"
            className="font-display text-2xl md:text-3xl font-extrabold text-white mt-0.5"
          >
            Picked For You
          </h2>
          {basedOn.genres?.length > 0 && (
            <p className="text-xs text-zinc-400 mt-1">
              Based on your spins in{" "}
              <span className="text-zinc-200 font-semibold capitalize">
                {basedOn.genres.slice(0, 3).join(", ")}
              </span>
            </p>
          )}
        </div>
        <Link
          to="/browse"
          className="text-xs font-bold text-zinc-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
        >
          Explore more
          <span className="material-symbols-outlined text-sm">
            arrow_forward
          </span>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {recommendations.slice(0, 6).map((song, idx) => (
          <SongCard
            key={song._id}
            data={song}
            index={idx}
            onPlay={() => play(song, recommendations, idx)}
          />
        ))}
      </div>
    </section>
  );
};

export default ForYouSection;
