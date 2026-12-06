import { useState, useMemo, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import usePlayerStore from "@/stores/usePlayerStore";
import { usePaginatedSongs, useDeleteSong } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import EditSong from "./EditSong";
import StatsCard from "./StatsCard";
import { GENRES } from "@/constants/musicData";
import { useSongDurations } from "@/hooks/useSongDurations";
import ConfirmModal from "@/modules/shared/ConfirmModal";
import { displayArtist, getSongGenres } from "@/utils/displayUtils";
import { formatGenreLabel } from "@/utils/catalogValidation";

// Dashboard Song List Row Component
export const SongListRow = ({
  data,
  index,
  allSongs,
  setSongToEdit,
  onDelete,
  isSelected,
  onSelect,
}) => {
  const play = usePlayerStore((s) => s.play);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = async () => {
    try {
      // Delete from database using mutation (backend handles Cloudinary cleanup)
      await onDelete(data._id);
      toast.success(`"${data.name}" deleted successfully`);
    } catch {
      toast.error("Failed to delete song");
    }
  };

  const addToContext = () => {
    play(data, allSongs || [data], index);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.03 }}
      className={`group relative grid grid-cols-[auto_auto_1fr_auto] md:grid-cols-[auto_auto_1fr_1fr_auto_auto_auto] gap-4 items-center p-3 rounded-xl transition-all border ${
        isSelected
          ? "bg-amber-500/10 border-amber-500/40"
          : "bg-[#13131b]/70 hover:bg-[#191924] border-white/[0.06] hover:border-white/[0.12]"
      }`}
    >
      {/* Checkbox */}
      <div className="flex items-center justify-center">
        <input
          type="checkbox"
          aria-label={`Select ${data.name}`}
          checked={isSelected}
          onChange={(e) => {
            e.stopPropagation();
            onSelect(data._id);
          }}
          className="w-4 h-4 rounded-sm accent-amber-500 cursor-pointer"
        />
      </div>

      {/* Image */}
      <button
        type="button"
        aria-label={`Play ${data.name}`}
        className="w-10 h-10 md:w-12 md:h-12 rounded-lg overflow-hidden relative shadow-sm cursor-pointer shrink-0 ring-1 ring-white/10 group-hover:ring-amber-500/40 transition-all bg-[#0d0d14]"
        onClick={addToContext}
      >
        <img
          src={getOptimizedImageUrl(data.imageURL, { width: 120 }) || "/logo192.png"}
          alt={data.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
          <span className="material-symbols-outlined filled text-amber-400 text-lg">
            play_arrow
          </span>
        </div>
      </button>

      {/* Name & Artist */}
      <div className="flex flex-col min-w-0">
        <p
          className="text-sm font-bold text-white truncate group-hover:text-amber-400 transition-colors"
          title={data.name}
        >
          {data.name}
        </p>
        <p
          className="text-xs text-zinc-400 truncate"
          title={displayArtist(data)}
        >
          {displayArtist(data)}
        </p>
      </div>

      {/* Album & Genres (Desktop) */}
      <div className="hidden md:flex flex-col min-w-0">
        <p className="text-xs text-zinc-300 truncate">
          {typeof data.album === "object"
            ? data.album?.name
            : data.album || "Single"}
        </p>
        <div
          className="flex flex-wrap gap-1 mt-1"
          title={getSongGenres(data).map(formatGenreLabel).join(", ")}
        >
          {(() => {
            const genres = getSongGenres(data);
            const visible = genres.slice(0, 2);
            const extra = genres.length - visible.length;
            return (
              <>
                {visible.map((g) => (
                  <span
                    key={g}
                    className="text-[10px] uppercase font-bold text-zinc-300 border border-white/[0.08] px-1.5 py-0.5 rounded bg-white/[0.04]"
                  >
                    {formatGenreLabel(g)}
                  </span>
                ))}
                {extra > 0 && (
                  <span className="text-[10px] font-bold text-amber-300 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/25">
                    +{extra}
                  </span>
                )}
              </>
            );
          })()}
        </div>
      </div>

      {/* Status */}
      <div className="hidden md:flex justify-start">
        {data.isPublic === false ? (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase">
            Private
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
            Public
          </span>
        )}
      </div>

      {/* Duration */}
      <div className="text-xs text-zinc-400 font-mono font-medium hidden md:block text-right pr-4">
        {data.duration && data.duration > 0
          ? `${Math.floor(data.duration / 60)}:${String(Math.floor(data.duration % 60)).padStart(2, "0")}`
          : "--:--"}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-1.5 relative z-20 shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
        <motion.button
          type="button"
          aria-label={`Edit ${data.name}`}
          whileTap={{ scale: 0.92 }}
          onClick={(e) => {
            e.stopPropagation();
            setSongToEdit(data);
          }}
          className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-amber-500 text-zinc-300 hover:text-zinc-950 flex items-center justify-center transition-colors"
          title="Edit Song"
        >
          <span className="material-symbols-outlined text-[17px]">edit</span>
        </motion.button>
        <motion.button
          type="button"
          aria-label={`Delete ${data.name}`}
          whileTap={{ scale: 0.92 }}
          onClick={(e) => {
            e.stopPropagation();
            setShowDeleteConfirm(true);
          }}
          className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-red-500 text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
          title="Delete Song"
        >
          <span className="material-symbols-outlined text-[17px]">delete</span>
        </motion.button>
      </div>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Song"
        message={`Are you sure you want to delete "${data.name}"? This will also remove the audio and image files.`}
        confirmLabel="Delete"
      />
    </motion.div>
  );
};

// DashboardSongs Component
export default function DashboardSongs() {
  const [songFilter, setSongFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOption, setSortOption] = useState("newest");
  const [selectedSongs, setSelectedSongs] = useState([]);
  const [songToEdit, setSongToEdit] = useState(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const itemsPerPage = 20;

  // React Query hooks
  // Debounce filter for API performance
  const [debouncedFilter, setDebouncedFilter] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilter(songFilter);
      setPage(1); // Reset page on filter change
    }, 500);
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

  // Extract songs array from paginated response
  const songs = useMemo(() => songsResponse?.data ?? [], [songsResponse?.data]);
  const { totalPages, total: totalSongs } = songsResponse?.pagination || {};
  const totalCount = totalSongs ?? songs.length;

  const displaySongs = useSongDurations(songs);

  // Stats Logic (Note: This operates on the fetched page data unless we have a separate stats API.
  // For a real app, you'd want a separate "stats" endpoint. Here we'll mock or estimate based on what we see)
  // Assuming 'totalCount' gives real total. We can't know exact private count without API.
  // We'll calculate stats based on *current* view or pass basic counts.
  const stats = useMemo(() => {
    const publicCount = songs.filter((s) => s.isPublic !== false).length;
    const privateCount = songs.filter((s) => s.isPublic === false).length;
    return {
      total: totalCount || 0,
      publicCount,
      privateCount,
    };
  }, [totalCount, songs]);

  // Bulk Selection Logic
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedSongs(displaySongs.map((s) => s._id));
    } else {
      setSelectedSongs([]);
    }
  };

  const handleSelectSong = (id) => {
    if (selectedSongs.includes(id)) {
      setSelectedSongs(selectedSongs.filter((sId) => sId !== id));
    } else {
      setSelectedSongs([...selectedSongs, id]);
    }
  };

  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const handleBulkDelete = async () => {
    for (const id of selectedSongs) {
      await deleteSongMutation.mutateAsync(id);
    }
    setSelectedSongs([]);
    toast.success("Songs deleted successfully");
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          title="Total Songs"
          value={stats.total}
          icon="library_music"
          color="#f59e0b"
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

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-3.5 justify-between items-center bg-[#13131b] p-4 rounded-2xl border border-white/[0.08]">
        {/* Search */}
        <div className="relative w-full md:w-96 group">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-amber-400 transition-colors">
            search
          </span>
          <input
            type="text"
            aria-label="Search songs"
            placeholder="Search songs by title, artist..."
            value={songFilter}
            onChange={(e) => setSongFilter(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-[#0d0d14] border border-white/[0.08] rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-colors"
          />
        </div>

        <div className="flex flex-wrap gap-3 items-center w-full md:w-auto">
          {/* Action Bar (Bulk) */}
          {selectedSongs.length > 0 && (
            <motion.button
              type="button"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="flex items-center gap-1.5 px-4 h-10 bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/30 rounded-xl text-xs font-bold transition-all"
            >
              <span className="material-symbols-outlined text-lg">delete</span>
              Delete ({selectedSongs.length})
            </motion.button>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-2 w-full sm:w-auto flex-1">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex-1 h-10 pl-3 pr-8 bg-[#0d0d14] border border-white/[0.08] rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60 min-w-30"
            >
              <option value="all" className="bg-[#161621]">
                All Categories
              </option>
              {GENRES.map((g) => (
                <option key={g.id} value={g.id} className="bg-[#161621]">
                  {g.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort songs"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="flex-1 h-10 pl-3 pr-8 bg-[#0d0d14] border border-white/[0.08] rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60 min-w-30"
            >
              <option value="newest" className="bg-[#161621]">
                Newest First
              </option>
              <option value="oldest" className="bg-[#161621]">
                Oldest First
              </option>
              <option value="a-z" className="bg-[#161621]">
                A-Z
              </option>
              <option value="z-a" className="bg-[#161621]">
                Z-A
              </option>
            </select>
          </div>

          {/* Add New Button */}
          <NavLink
            to="/admin/songs/upload"
            className="h-10 px-4 flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-xl shadow-lg shadow-amber-500/20 font-bold text-sm transition-all shrink-0"
            title="Add New Song"
          >
            <span className="material-symbols-outlined text-[19px]">add</span>
            <span>Add Song</span>
          </NavLink>
        </div>
      </div>

      {/* Song List Container */}
      <div className="bg-[#13131b] rounded-2xl border border-white/[0.08] overflow-hidden flex flex-col min-h-100">
        {/* List Header */}
        <div className="grid grid-cols-[auto_auto_1fr_auto] md:grid-cols-[auto_auto_1fr_1fr_auto_auto_auto] gap-4 p-4 border-b border-white/[0.06] bg-[#161621] text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              aria-label="Select all songs"
              className="w-4 h-4 rounded-sm accent-amber-500 cursor-pointer"
              onChange={handleSelectAll}
              checked={
                displaySongs.length > 0 &&
                selectedSongs.length === displaySongs.length
              }
            />
          </div>
          <span className="w-12">Cover</span>
          <span>Song Details</span>
          <span className="hidden md:block">Album & Tag</span>
          <span className="hidden md:block">Status</span>
          <span className="hidden md:block text-right pr-4">Time</span>
          <span className="text-right">Action</span>
        </div>

        <div className="flex flex-col gap-2 p-2.5">
          {/* Loading Skeletons */}
          {isLoading &&
            [...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-16 w-full animate-pulse bg-white/[0.04] rounded-xl"
              />
            ))}

          {/* Songs List */}
          {!isLoading &&
            displaySongs?.map((song, i) => (
              <SongListRow
                key={song._id}
                data={song}
                index={i}
                allSongs={displaySongs}
                setSongToEdit={setSongToEdit}
                onDelete={(id) => deleteSongMutation.mutateAsync(id)}
                isSelected={selectedSongs.includes(song._id)}
                onSelect={handleSelectSong}
              />
            ))}

          {/* Empty State */}
          {!isLoading && (!displaySongs || displaySongs.length === 0) && (
            <div className="w-full py-20 flex flex-col items-center justify-center text-gray-500 gap-4">
              <span className="material-symbols-outlined text-4xl opacity-50">
                music_off
              </span>
              <p>No songs found using current filters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Pagination Controls */}
      {!isLoading && totalPages > 1 && (
        <div className="w-full flex items-center justify-center gap-4 py-2">
          <button
            type="button"
            className={`px-4 py-2 rounded-xl font-bold text-xs sm:text-sm border border-white/[0.08] ${
              page === 1
                ? "bg-[#13131b] text-zinc-500 cursor-not-allowed opacity-50"
                : "bg-[#13131b] text-white hover:bg-amber-500 hover:border-amber-500 hover:text-zinc-950 transition-colors"
            }`}
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>

          <span className="text-xs sm:text-sm font-mono text-zinc-400">
            Page <span className="text-white font-bold">{page}</span> of{" "}
            {totalPages}
          </span>

          <button
            type="button"
            className={`px-4 py-2 rounded-xl font-bold text-xs sm:text-sm border border-white/[0.08] ${
              page >= totalPages
                ? "bg-[#13131b] text-zinc-500 cursor-not-allowed opacity-50"
                : "bg-[#13131b] text-white hover:bg-amber-500 hover:border-amber-500 hover:text-zinc-950 transition-colors"
            }`}
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      )}

      {/* Edit Song Modal */}
      {songToEdit && (
        <EditSong
          data={songToEdit}
          close={() => setSongToEdit(null)}
          refreshData={() => refetch()}
        />
      )}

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
