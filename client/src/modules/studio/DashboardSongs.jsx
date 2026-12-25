import { useState, useMemo, useEffect } from "react";
import { NavLink } from "react-router-dom";
import toast from "react-hot-toast";
import usePlayerStore from "@/stores/usePlayerStore";
import { usePaginatedSongs, useDeleteSong } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import EditSong from "./EditSong";
import StatsCard from "./StatsCard";
import AdminDataGrid from "./AdminDataGrid";
import { Skeleton } from "@/modules/shared";
import { GENRES } from "@/constants/musicData";
import { useSongDurations } from "@/hooks/useSongDurations";
import ConfirmModal from "@/modules/shared/ConfirmModal";
import { displayArtist, getSongGenres } from "@/utils/displayUtils";
import { formatDuration, formatGenreLabel } from "@/utils/catalogValidation";

export default function DashboardSongs() {
  const play = usePlayerStore((s) => s.play);
  const [songFilter, setSongFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOption, setSortOption] = useState("newest");
  const [selectedSongs, setSelectedSongs] = useState([]);
  const [songToEdit, setSongToEdit] = useState(null);
  const [songToDelete, setSongToDelete] = useState(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const [page, setPage] = useState(1);
  const itemsPerPage = 20;
  const [debouncedFilter, setDebouncedFilter] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilter(songFilter);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [songFilter]);

  const {
    data: songsResponse,
    isLoading,
    refetch,
  } = usePaginatedSongs({
    search: debouncedFilter,
    genre: categoryFilter !== "all" ? categoryFilter : undefined,
    sort: sortOption,
    page,
    limit: itemsPerPage,
  });
  const deleteSongMutation = useDeleteSong();

  const songs = useMemo(() => songsResponse?.data ?? [], [songsResponse?.data]);
  const { totalPages = 1, total: totalSongs } = songsResponse?.pagination || {};
  const totalCount = totalSongs ?? songs.length;

  const displaySongs = useSongDurations(songs);

  const stats = useMemo(() => {
    const publicCount = songs.filter((s) => s.isPublic !== false).length;
    const privateCount = songs.filter((s) => s.isPublic === false).length;
    return {
      total: totalCount || 0,
      publicCount,
      privateCount,
    };
  }, [totalCount, songs]);

  const handleToggleRow = (id) => {
    setSelectedSongs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleAll = (checked) => {
    setSelectedSongs(checked ? displaySongs.map((s) => s._id) : []);
  };

  const handleSingleDelete = async () => {
    if (!songToDelete) return;
    try {
      await deleteSongMutation.mutateAsync(songToDelete._id);
      toast.success(`"${songToDelete.name}" deleted successfully`);
    } catch {
      toast.error("Failed to delete song");
    } finally {
      setSongToDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    for (const id of selectedSongs) {
      await deleteSongMutation.mutateAsync(id);
    }
    setSelectedSongs([]);
    toast.success("Songs deleted successfully");
  };

  const handleHeaderSort = (key) => {
    if (key === "song") {
      setSortOption((prev) => (prev === "a-z" ? "z-a" : "a-z"));
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "song",
        label: "Track",
        width: "minmax(14rem, 1.5fr)",
        sortable: true,
        skeleton: () => (
          <div className="flex items-center gap-3 w-full">
            <Skeleton variant="rect" className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 space-y-1.5 min-w-0">
              <Skeleton variant="text" className="w-3/5 h-4" />
              <Skeleton variant="text" className="w-2/5 h-3" />
            </div>
          </div>
        ),
        render: (song, idx) => (
          <div className="flex items-center gap-3 min-w-0 w-full">
            <button
              type="button"
              aria-label={`Play ${song.name}`}
              onClick={() => play(song, displaySongs, idx)}
              className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-white/10 group-hover:border-teal-400/50 transition-colors bg-surface-card cursor-pointer"
            >
              <img
                src={
                  getOptimizedImageUrl(song.imageURL, { width: 120 }) ||
                  "/logo192.png"
                }
                alt={song.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <span className="material-symbols-outlined filled text-teal-400 text-lg">
                  play_arrow
                </span>
              </span>
            </button>
            <div className="flex flex-col min-w-0">
              <span
                className="text-sm font-semibold text-white truncate group-hover:text-teal-300 transition-colors"
                title={song.name}
              >
                {song.name}
              </span>
              <span
                className="text-xs text-zinc-400 truncate"
                title={displayArtist(song)}
              >
                {displayArtist(song)}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "albumGenres",
        label: "Album & Genres",
        width: "minmax(10rem, 1fr)",
        skeleton: () => (
          <div className="space-y-1.5 w-full">
            <Skeleton variant="text" className="w-2/3 h-3.5" />
            <Skeleton variant="text" className="w-1/2 h-4 rounded-full" />
          </div>
        ),
        render: (song) => {
          const genres = getSongGenres(song);
          const visible = genres.slice(0, 2);
          const extra = genres.length - visible.length;
          const albumName =
            typeof song.album === "object" ? song.album?.name : song.album;

          return (
            <div className="flex flex-col min-w-0 w-full">
              <span className="text-xs text-zinc-300 truncate">
                {albumName || "Single"}
              </span>
              <div
                className="flex flex-nowrap overflow-hidden gap-1 mt-1"
                title={genres.map(formatGenreLabel).join(", ")}
              >
                {visible.map((g) => (
                  <span
                    key={g}
                    className="text-[10px] uppercase font-bold text-zinc-300 border border-white/8 px-1.5 py-0.5 rounded bg-white/4 whitespace-nowrap shrink-0"
                  >
                    {formatGenreLabel(g)}
                  </span>
                ))}
                {extra > 0 && (
                  <span className="text-[10px] font-bold text-teal-300 px-1.5 py-0.5 rounded bg-teal-500/15 border border-teal-500/25 whitespace-nowrap shrink-0">
                    +{extra}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: "status",
        label: "Visibility",
        width: "6.5rem",
        skeleton: () => <Skeleton variant="rect" className="w-16 h-5 rounded-full" />,
        render: (song) =>
          song.isPublic === false ? (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase whitespace-nowrap shrink-0">
              Private
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase whitespace-nowrap shrink-0">
              Public
            </span>
          ),
      },
      {
        key: "plays",
        label: "Plays",
        width: "5.5rem",
        align: "right",
        skeleton: () => <Skeleton variant="text" className="w-12 h-3.5" />,
        render: (song) => (
          <span className="text-xs font-mono tabular-nums text-zinc-300 whitespace-nowrap">
            {(song.playCount || 0).toLocaleString()}
          </span>
        ),
      },
      {
        key: "duration",
        label: "Time",
        width: "4.5rem",
        align: "right",
        skeleton: () => <Skeleton variant="text" className="w-10 h-3.5" />,
        render: (song) => (
          <span className="text-xs font-mono tabular-nums text-zinc-400 whitespace-nowrap">
            {song.duration > 0 ? formatDuration(song.duration) : "--:--"}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Actions",
        width: "5.5rem",
        align: "right",
        skeleton: () => (
          <div className="flex gap-1.5">
            <Skeleton variant="rect" className="w-8 h-8 rounded-lg" />
            <Skeleton variant="rect" className="w-8 h-8 rounded-lg" />
          </div>
        ),
        render: (song) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap shrink-0">
            <button
              type="button"
              aria-label={`Edit ${song.name}`}
              onClick={() => setSongToEdit(song)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-teal-500 text-zinc-300 hover:text-black flex items-center justify-center transition-colors cursor-pointer"
              title="Edit Song"
            >
              <span className="material-symbols-outlined text-[17px]">
                edit
              </span>
            </button>
            <button
              type="button"
              aria-label={`Delete ${song.name}`}
              onClick={() => setSongToDelete(song)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Delete Song"
            >
              <span className="material-symbols-outlined text-[17px]">
                delete
              </span>
            </button>
          </div>
        ),
      },
    ],
    [displaySongs, play],
  );

  return (
    <div className="w-full min-w-0 flex flex-col gap-6 pb-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          title="Total Songs"
          value={stats.total}
          icon="library_music"
          color="#14b8a6"
          change={0}
          trend="neutral"
        />
        <StatsCard
          title="Public Tracks"
          value={stats.publicCount}
          icon="public"
          color="#34d399"
          change={0}
          trend="neutral"
        />
        <StatsCard
          title="Private Tracks"
          value={stats.privateCount}
          icon="lock"
          color="#f87171"
          change={0}
          trend="neutral"
        />
      </div>

      <AdminDataGrid
        columns={columns}
        rows={displaySongs}
        isLoading={isLoading}
        selectable
        selectedIds={selectedSongs}
        onToggleRow={handleToggleRow}
        onToggleAll={handleToggleAll}
        onClearSelection={() => setSelectedSongs([])}
        bulkActionLabel="Delete"
        onBulkAction={() => setShowBulkDeleteConfirm(true)}
        searchValue={songFilter}
        onSearchChange={setSongFilter}
        searchPlaceholder="Search songs by title, artist..."
        searchAriaLabel="Search songs"
        sortKey={sortOption === "a-z" || sortOption === "z-a" ? "song" : ""}
        sortDir={sortOption === "z-a" ? "desc" : "asc"}
        onSortChange={handleHeaderSort}
        filtersSlot={
          <>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 pl-3 pr-8 bg-surface-card border border-white/8 rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-teal-500/60 cursor-pointer"
            >
              <option value="all" className="bg-surface-card">
                All Genres
              </option>
              {GENRES.map((g) => (
                <option key={g.id} value={g.id} className="bg-surface-card">
                  {g.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort songs"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="h-10 pl-3 pr-8 bg-surface-card border border-white/8 rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-teal-500/60 cursor-pointer"
            >
              <option value="newest" className="bg-surface-card">
                Newest First
              </option>
              <option value="oldest" className="bg-surface-card">
                Oldest First
              </option>
              <option value="a-z" className="bg-surface-card">
                A-Z
              </option>
              <option value="z-a" className="bg-surface-card">
                Z-A
              </option>
            </select>
          </>
        }
        toolbarActionsSlot={
          <NavLink
            to="/admin/songs/upload"
            className="h-10 px-4 inline-flex items-center justify-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-black rounded-xl font-bold text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[19px]">add</span>
            <span>Add Song</span>
          </NavLink>
        }
        renderMobileRow={(song, idx, { selected, onToggle }) => (
          <div className="flex items-center gap-3 min-w-0">
            <input
              type="checkbox"
              aria-label={`Select ${song.name}`}
              checked={selected}
              onChange={onToggle}
              className="w-4 h-4 rounded-sm accent-teal-500 shrink-0"
            />
            <button
              type="button"
              onClick={() => play(song, displaySongs, idx)}
              aria-label={`Play ${song.name}`}
              className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-white/10 bg-surface-card"
            >
              <img
                src={
                  getOptimizedImageUrl(song.imageURL, { width: 120 }) ||
                  "/logo192.png"
                }
                alt={song.name}
                className="w-full h-full object-cover"
              />
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {song.name}
              </p>
              <p className="text-xs text-zinc-400 truncate">
                {displayArtist(song)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <button
                type="button"
                aria-label={`Edit ${song.name}`}
                onClick={() => setSongToEdit(song)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-teal-500 text-zinc-300 hover:text-black flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[17px]">
                  edit
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete ${song.name}`}
                onClick={() => setSongToDelete(song)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500 text-zinc-300 hover:text-white flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[17px]">
                  delete
                </span>
              </button>
            </div>
          </div>
        )}
        pagination={{
          page,
          totalPages,
          totalItems: totalCount,
          pageSize: itemsPerPage,
          itemLabel: "songs",
          onPageChange: setPage,
        }}
        emptyIcon="music_off"
        emptyTitle="No songs match your filters"
        emptySubtitle="Try clearing the search query or selecting another genre."
      />

      {songToEdit && (
        <EditSong
          data={songToEdit}
          close={() => setSongToEdit(null)}
          refreshData={() => refetch()}
        />
      )}

      <ConfirmModal
        isOpen={!!songToDelete}
        onClose={() => setSongToDelete(null)}
        onConfirm={handleSingleDelete}
        title="Delete Song"
        message={`Are you sure you want to delete "${songToDelete?.name || ""}"? This will also remove the audio and image files.`}
        confirmLabel="Delete"
      />

      <ConfirmModal
        isOpen={showBulkDeleteConfirm}
        onClose={() => setShowBulkDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        title="Delete Songs"
        message={`Are you sure you want to delete ${selectedSongs.length} song(s)? This action cannot be undone.`}
        confirmLabel="Delete All"
      />
    </div>
  );
}
