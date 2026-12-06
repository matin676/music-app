import { Link } from "react-router-dom";
import { usePublicPlaylists } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

const AdminPromotions = () => {
  const { data, isLoading } = usePublicPlaylists({ limit: 20 });
  const playlists = Array.isArray(data)
    ? data
    : data?.data || data?.playlists || [];

  return (
    <div className="text-white space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            Featured &amp; Public Playlists
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Live public playlists visible across discovery and curation
          </p>
        </div>
        <span className="font-mono text-xs font-semibold px-3 py-1.5 rounded-full bg-[#13131b] border border-white/[0.08] text-amber-300 self-start sm:self-auto">
          {playlists.length} public {playlists.length === 1 ? "playlist" : "playlists"}
        </span>
      </div>

      {isLoading ? (
        <div className="bg-[#13131b] rounded-2xl p-10 border border-white/[0.08] text-center text-zinc-400">
          Loading public playlists...
        </div>
      ) : playlists.length === 0 ? (
        <div className="bg-[#13131b] rounded-2xl p-12 border border-white/[0.08] flex flex-col items-center justify-center text-center gap-2 text-zinc-400">
          <span className="material-symbols-outlined text-4xl text-zinc-600">
            queue_music
          </span>
          <p className="text-white font-semibold">No public playlists yet</p>
          <p className="text-xs text-zinc-500">
            Create a playlist and switch visibility to Public to feature it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {playlists.map((playlist) => (
            <div
              key={playlist._id}
              className="bg-[#13131b] rounded-2xl p-4 border border-white/[0.08] flex items-center justify-between gap-4 hover:border-amber-500/30 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {playlist.imageURL ? (
                  <img
                    src={
                      getOptimizedImageUrl(playlist.imageURL, { width: 140 }) ||
                      "/logo192.png"
                    }
                    alt={playlist.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#0d0d14] border border-white/[0.06]"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-white/[0.05] border border-white/[0.06] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-zinc-400">
                      queue_music
                    </span>
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-white truncate">
                    {playlist.name}
                  </h3>
                  <p className="text-xs text-zinc-400 font-mono mt-0.5">
                    {playlist.songs?.length || 0}{" "}
                    {(playlist.songs?.length || 0) === 1 ? "track" : "tracks"} ·{" "}
                    {playlist.followers?.length || 0}{" "}
                    {(playlist.followers?.length || 0) === 1
                      ? "follower"
                      : "followers"}
                  </p>
                </div>
              </div>
              <Link
                to={`/playlist/${playlist.playlistId || playlist._id}`}
                className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-white/[0.07] hover:bg-amber-500 text-zinc-200 hover:text-zinc-950 shrink-0 transition-colors"
              >
                Open
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminPromotions;
