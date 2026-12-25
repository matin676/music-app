import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePublicPlaylists } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import AdminDataGrid from "./AdminDataGrid";
import { Skeleton } from "@/modules/shared";

export default function AdminPromotions() {
  const { data, isLoading } = usePublicPlaylists({ limit: 50 });
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("followers");
  const [sortDir, setSortDir] = useState("desc");

  const playlists = useMemo(() => {
    const raw = Array.isArray(data)
      ? data
      : data?.data || data?.playlists || [];
    const q = searchTerm.toLowerCase();
    const filtered = q
      ? raw.filter((pl) => pl.name?.toLowerCase().includes(q))
      : [...raw];

    filtered.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortBy === "playlist") return dir * (a.name || "").localeCompare(b.name || "");
      if (sortBy === "tracks")
        return dir * ((a.songs?.length || 0) - (b.songs?.length || 0));
      return dir * ((a.followers?.length || 0) - (b.followers?.length || 0));
    });

    return filtered;
  }, [data, searchTerm, sortBy, sortDir]);

  const handleSortChange = (key) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(key === "playlist" ? "asc" : "desc");
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "playlist",
        label: "Playlist",
        width: "minmax(14rem, 1.5fr)",
        sortable: true,
        skeleton: () => (
          <div className="flex items-center gap-3 w-full">
            <Skeleton variant="rect" className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton variant="text" className="w-1/2 h-4" />
              <Skeleton variant="text" className="w-1/3 h-3" />
            </div>
          </div>
        ),
        render: (playlist) => (
          <div className="flex items-center gap-3 min-w-0 w-full">
            <img
              src={
                getOptimizedImageUrl(playlist.imageURL, { width: 140 }) ||
                "/logo512.png"
              }
              alt={playlist.name}
              className="w-11 h-11 rounded-xl object-cover shrink-0 bg-surface-card border border-white/10"
              loading="lazy"
            />
            <div className="min-w-0">
              <p className="font-semibold text-sm text-white truncate">
                {playlist.name}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-zinc-500">
                ID {(playlist.playlistId || playlist._id || "").slice(-6).toUpperCase()}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "tracks",
        label: "Tracks",
        width: "6rem",
        align: "right",
        sortable: true,
        skeleton: () => <Skeleton variant="text" className="w-10 h-3.5" />,
        render: (playlist) => (
          <span className="text-xs font-mono tabular-nums text-zinc-300 whitespace-nowrap">
            {playlist.songs?.length || 0}
          </span>
        ),
      },
      {
        key: "followers",
        label: "Followers",
        width: "6.5rem",
        align: "right",
        sortable: true,
        skeleton: () => <Skeleton variant="text" className="w-10 h-3.5" />,
        render: (playlist) => (
          <span className="text-xs font-mono tabular-nums text-zinc-300 whitespace-nowrap">
            {playlist.followers?.length || 0}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Actions",
        width: "5.5rem",
        align: "right",
        skeleton: () => (
          <Skeleton variant="rect" className="w-16 h-8 rounded-full" />
        ),
        render: (playlist) => (
          <Link
            to={`/playlist/${playlist.playlistId || playlist._id}`}
            className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-white/8 hover:bg-teal-500 text-zinc-200 hover:text-black shrink-0 whitespace-nowrap transition-colors"
          >
            Open
          </Link>
        ),
      },
    ],
    [],
  );

  return (
    <div className="text-white space-y-6 pb-8 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Featured &amp; Public Playlists
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Live public playlists visible across discovery and curation
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs font-semibold px-3.5 py-1.5 rounded-full bg-surface-low border border-white/8 text-teal-300 self-start sm:self-auto whitespace-nowrap">
          {playlists.length} public {playlists.length === 1 ? "playlist" : "playlists"}
        </span>
      </div>

      <AdminDataGrid
        columns={columns}
        rows={playlists}
        isLoading={isLoading}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search public playlists..."
        searchAriaLabel="Search public playlists"
        sortKey={sortBy}
        sortDir={sortDir}
        onSortChange={handleSortChange}
        renderMobileRow={(playlist) => (
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={
                  getOptimizedImageUrl(playlist.imageURL, { width: 140 }) ||
                  "/logo512.png"
                }
                alt={playlist.name}
                className="w-11 h-11 rounded-xl object-cover shrink-0 bg-surface-card border border-white/10"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {playlist.name}
                </p>
                <p className="text-xs font-mono tabular-nums text-zinc-400">
                  {playlist.songs?.length || 0} tracks ·{" "}
                  {playlist.followers?.length || 0} followers
                </p>
              </div>
            </div>
            <Link
              to={`/playlist/${playlist.playlistId || playlist._id}`}
              className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-white/8 hover:bg-teal-500 text-zinc-200 hover:text-black shrink-0 whitespace-nowrap transition-colors"
            >
              Open
            </Link>
          </div>
        )}
        emptyIcon="queue_music"
        emptyTitle="No public playlists yet"
        emptySubtitle="Create a playlist and switch visibility to Public to feature it here."
      />
    </div>
  );
}
