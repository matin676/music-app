import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useArtists, useDeleteArtist } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import EditArtist from "./EditArtist";
import { Skeleton } from "@/modules/shared";
import StatsCard from "./StatsCard";
import ConfirmModal from "@/modules/shared/ConfirmModal";

// Artist List Row Component
export const ArtistListRow = ({
  data,
  index,
  setArtistToEdit,
  onDelete,
  isSelected,
  onSelect,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = async () => {
    try {
      await onDelete(data._id);
      setShowDeleteConfirm(false);
      toast.success(`"${data.name}" deleted successfully`);
    } catch (error) {
      toast.error("Failed to delete artist");
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: index * 0.05 }}
      className={`group relative grid grid-cols-[auto_auto_1fr_auto] md:grid-cols-[auto_auto_1fr_auto_auto] gap-4 items-center p-3 rounded-xl border transition-all ${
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
          onChange={() => onSelect(data._id)}
          className="w-4 h-4 rounded-sm accent-amber-500 cursor-pointer"
        />
      </div>

      {/* Image */}
      <div className="w-12 h-12 rounded-xl overflow-hidden relative border border-white/[0.08] bg-[#0d0d14]">
        <img
          src={getOptimizedImageUrl(data.imageURL, { width: 120 }) || "/logo192.png"}
          alt={data.name}
          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
      </div>

      {/* Name & ID */}
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <p className="text-sm font-bold text-white truncate group-hover:text-amber-400 transition-colors">
            {data.name}
          </p>
          {data.verified && (
            <span
              className="material-symbols-outlined filled text-amber-400 shrink-0 text-[16px]"
              title="Verified Artist"
            >
              verified
            </span>
          )}
        </div>
        <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider flex items-center gap-1">
          ID: <span className="text-zinc-400">{data._id.slice(-6)}</span>
        </p>
      </div>

      {/* Social Links */}
      <div className="hidden md:flex items-center gap-3">
        {data.instagram && (
          <a
            href={`https://instagram.com/${data.instagram}`}
            target="_blank"
            rel="noreferrer"
            className="w-8 h-8 rounded-full bg-white/[0.06] flex items-center justify-center text-zinc-400 hover:text-pink-400 hover:bg-white/[0.12] transition-all border border-white/[0.08]"
            title="Instagram"
          >
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm9.65 1.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
            </svg>
          </a>
        )}
        {data.twitter && (
          <a
            href={`https://x.com/${data.twitter}`}
            target="_blank"
            rel="noreferrer"
            className="w-8 h-8 rounded-full bg-white/[0.06] flex items-center justify-center text-zinc-400 hover:text-sky-400 hover:bg-white/[0.12] transition-all border border-white/[0.08]"
            title="X / Twitter"
          >
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.244 2H21l-6.56 7.5L22 22h-5.95l-4.66-6.1L6.06 22H3.3l7.01-8.01L2 2h6.1l4.21 5.56L18.244 2Zm-1.04 18h1.65L7.02 3.9H5.25L17.204 20Z" />
            </svg>
          </a>
        )}
        {!data.instagram && !data.twitter && (
          <span className="text-xs text-zinc-500 italic">No socials</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => setArtistToEdit(data)}
          aria-label={`Edit ${data.name}`}
          className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-amber-500 hover:text-zinc-950 text-zinc-300 flex items-center justify-center transition-all"
          title="Edit Details"
        >
          <span className="material-symbols-outlined text-[16px]">edit</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => setShowDeleteConfirm(true)}
          aria-label={`Delete ${data.name}`}
          className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-red-500 hover:text-white text-zinc-300 flex items-center justify-center transition-all"
          title="Delete Artist"
        >
          <span className="material-symbols-outlined text-[16px]">delete</span>
        </motion.button>
      </div>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Artist"
        message={`Are you sure you want to delete "${data.name}"? This will also remove the artist image.`}
        confirmLabel="Delete"
      />
    </motion.div>
  );
};

export default function DashboardArtists() {
  // Client-side filtering and sorting
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("newest");
  const [selectedArtists, setSelectedArtists] = useState([]);
  const [artistToEdit, setArtistToEdit] = useState(null);
  const navigate = useNavigate();

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // React Query hooks
  const { data: artists, isLoading, refetch } = useArtists();
  const deleteArtistMutation = useDeleteArtist();

  // Filter and Sort Logic
  const filteredArtists = useMemo(() => {
    if (!artists) return [];
    let result = [...artists];

    // Search
    if (searchTerm) {
      result = result.filter((artist) =>
        artist.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    // Sort
    result.sort((a, b) => {
      if (sortOption === "a-z") return a.name.localeCompare(b.name);
      if (sortOption === "z-a") return b.name.localeCompare(a.name);
      if (sortOption === "newest") return 0; // Assuming newest first is default order from backend, or check timestamps if available
      return 0;
    });

    return result;
  }, [artists, searchTerm, sortOption]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredArtists.length / itemsPerPage);
  const displayArtists = filteredArtists.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedArtists(filteredArtists.map((a) => a._id));
    } else {
      setSelectedArtists([]);
    }
  };

  const handleSelectArtist = (id) => {
    if (selectedArtists.includes(id)) {
      setSelectedArtists(selectedArtists.filter((aId) => aId !== id));
    } else {
      setSelectedArtists([...selectedArtists, id]);
    }
  };

  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const handleBulkDelete = async () => {
    const toastId = toast.loading("Deleting artists...");
    try {
      for (const id of selectedArtists) {
        await deleteArtistMutation.mutateAsync(id);
      }
      setSelectedArtists([]);
      toast.success("Artists deleted successfully", { id: toastId });
    } catch (e) {
      toast.error("Failed to delete some artists", { id: toastId });
    }
  };

  // Derived Stats
  const stats = useMemo(() => {
    const total = artists?.length || 0;
    const verified = artists?.filter((a) => a.verified).length || 0;
    // Count artists created this month
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const newThisMonth =
      artists?.filter((a) => new Date(a.createdAt) >= monthStart).length || 0;
    return { total, verified, newThisMonth };
  }, [artists]);

  return (
    <div className="w-full flex flex-col gap-6 pb-20">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          title="Total Artists"
          value={stats.total}
          icon="groups"
          color="#f59e0b"
          change={0}
          trend="neutral"
        />
        <StatsCard
          title="Verified Artists"
          value={stats.verified}
          icon="verified"
          color="#38bdf8"
          change={0}
          trend="neutral"
        />
        <StatsCard
          title="New this Month"
          value={stats.newThisMonth}
          icon="person_add"
          color="#34d399"
          change={0}
          trend={stats.newThisMonth > 0 ? "up" : "neutral"}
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
            placeholder="Search artists..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full h-10 pl-10 pr-4 bg-[#0d0d14] border border-white/[0.08] rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-colors"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {selectedArtists.length > 0 ? (
            <motion.button
              type="button"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="h-10 px-4 bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <span className="material-symbols-outlined text-lg">delete</span>
              Delete ({selectedArtists.length})
            </motion.button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative h-10 min-w-[150px]">
                <select
                  aria-label="Sort artists"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                  className="w-full h-full bg-[#0d0d14] border border-white/[0.08] rounded-xl text-zinc-200 px-3 pr-8 text-sm focus:border-amber-500/60 outline-none appearance-none cursor-pointer"
                >
                  <option value="newest" className="bg-[#161621] text-white">
                    Newest First
                  </option>
                  <option value="a-z" className="bg-[#161621] text-white">
                    Name (A-Z)
                  </option>
                  <option value="z-a" className="bg-[#161621] text-white">
                    Name (Z-A)
                  </option>
                </select>
                <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none text-lg">
                  sort
                </span>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate("/admin/artists/new")}
                className="h-10 px-4 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition-all whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[19px]">add</span>
                Add Artist
              </motion.button>
            </div>
          )}
        </div>
      </div>

      {/* List Container */}
      <div className="bg-[#13131b] rounded-2xl border border-white/[0.08] overflow-hidden flex flex-col min-h-[400px]">
        {/* Table Header */}
        <div className="grid grid-cols-[auto_auto_1fr_auto] md:grid-cols-[auto_auto_1fr_auto_auto] gap-4 p-4 border-b border-white/[0.06] bg-[#161621] text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          <div className="flex items-center justify-center w-6">
            <input
              type="checkbox"
              aria-label="Select all artists"
              className="w-4 h-4 rounded-sm accent-amber-500 cursor-pointer"
              onChange={handleSelectAll}
              checked={
                filteredArtists.length > 0 &&
                selectedArtists.length === filteredArtists.length
              }
            />
          </div>
          <span className="w-12 text-center">Image</span>
          <span>Artist Details</span>
          <span className="hidden md:block">Socials</span>
          <span className="text-right">Actions</span>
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

          {/* Artist List */}
          {!isLoading && displayArtists.length > 0 && (
            <AnimatePresence mode="popLayout">
              {displayArtists.map((artist, i) => (
                <ArtistListRow
                  key={artist._id}
                  data={artist}
                  index={i}
                  setArtistToEdit={setArtistToEdit}
                  onDelete={(id) => deleteArtistMutation.mutateAsync(id)}
                  isSelected={selectedArtists.includes(artist._id)}
                  onSelect={handleSelectArtist}
                />
              ))}
            </AnimatePresence>
          )}

          {/* Empty State */}
          {!isLoading && filteredArtists.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-3">
              <span className="material-symbols-outlined text-4xl opacity-50">
                search_off
              </span>
              <p className="text-sm">No artists found matching your search.</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {filteredArtists.length > 0 && (
          <div className="p-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 bg-[#111118]">
            <p className="text-xs font-mono text-zinc-400">
              Showing{" "}
              <span className="text-white font-bold">
                {Math.min(
                  (currentPage - 1) * itemsPerPage + 1,
                  filteredArtists.length,
                )}
              </span>{" "}
              to{" "}
              <span className="text-white font-bold">
                {Math.min(currentPage * itemsPerPage, filteredArtists.length)}
              </span>{" "}
              of{" "}
              <span className="text-white font-bold">
                {filteredArtists.length}
              </span>{" "}
              artists
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-8 h-8 rounded-lg bg-[#191924] hover:bg-white/[0.08] text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-sm">
                  chevron_left
                </span>
              </button>

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let p = i + 1;
                if (totalPages > 5 && currentPage > 3) {
                  p = currentPage - 2 + i;
                  if (p > totalPages) p = totalPages - (4 - i);
                }

                return (
                  <button
                    type="button"
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-all ${
                      currentPage === p
                        ? "bg-amber-500 text-zinc-950"
                        : "bg-[#191924] text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="w-8 h-8 rounded-lg bg-[#191924] hover:bg-white/[0.08] text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-sm">
                  chevron_right
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {artistToEdit && (
        <EditArtist
          data={artistToEdit}
          close={() => setArtistToEdit(null)}
          refreshData={() => refetch()}
        />
      )}

      <ConfirmModal
        isOpen={showBulkDeleteConfirm}
        onClose={() => setShowBulkDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        title="Delete Artists"
        message={`Are you sure you want to delete ${selectedArtists.length} artist(s)? This action cannot be undone.`}
        confirmLabel="Delete All"
      />
    </div>
  );
}
