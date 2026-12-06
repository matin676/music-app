import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useAlbums, useDeleteAlbum } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import EditAlbum from "./EditAlbum";
import { Skeleton } from "@/modules/shared";
import ConfirmModal from "@/modules/shared/ConfirmModal";

// Album Card Component
const AlbumCard = ({
  data,
  index,
  setAlbumToEdit,
  onDelete,
  isSelected,
  onSelect,
  navigate,
}) => {
  const [isDelete, setIsDelete] = useState(false);

  const handleDelete = async () => {
    try {
      await onDelete(data._id);
      setIsDelete(false);
      toast.success(`"${data.name}" deleted successfully`);
    } catch (error) {
      toast.error("Failed to delete album");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
      className={`group relative flex flex-col gap-3 p-2.5 rounded-2xl transition-all duration-300 border cursor-default ${
        isSelected
          ? "ring-2 ring-amber-500 bg-amber-500/10 border-amber-500/30"
          : "bg-[#13131b]/70 hover:bg-[#191924] border-white/[0.06] hover:border-white/[0.14]"
      }`}
    >
      <div
        onClick={() => !isSelected && navigate(`/admin/albums/${data._id}`)}
        className="relative aspect-square rounded-xl overflow-hidden bg-[#0d0d14] shadow-lg transition-all duration-300 cursor-pointer"
      >
        <img
          src={getOptimizedImageUrl(data.imageURL, { width: 400 }) || "/logo512.png"}
          alt={data.name}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent opacity-60" />

        <div
          className={`absolute top-2.5 left-2.5 z-10 transition-opacity duration-200 ${isSelected ? "opacity-100" : "opacity-100 lg:opacity-0 group-hover:opacity-100"}`}
        >
          <input
            type="checkbox"
            aria-label={`Select ${data.name}`}
            checked={isSelected}
            onChange={() => onSelect(data._id)}
            className="w-4 h-4 rounded-sm accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Hover Actions */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <motion.span
            whileTap={{ scale: 0.92 }}
            className="w-11 h-11 rounded-full bg-amber-500 shadow-lg flex items-center justify-center text-zinc-950"
          >
            <span className="material-symbols-outlined filled">
              open_in_new
            </span>
          </motion.span>
        </div>
      </div>

      <div className="flex flex-col px-1">
        <div className="flex justify-between items-start gap-2">
          <h3
            onClick={() => navigate(`/admin/albums/${data._id}`)}
            className="text-white text-sm font-bold leading-tight truncate group-hover:text-amber-400 transition-colors cursor-pointer"
            title={data.name}
          >
            {data.name}
          </h3>

          <div className="relative">
            <button
              type="button"
              aria-label={`Edit ${data.name}`}
              onClick={() => setAlbumToEdit(data)}
              className="text-zinc-400 hover:text-amber-400 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">
                edit
              </span>
            </button>
          </div>
        </div>

        <p className="text-zinc-400 text-xs truncate mt-0.5">
          {typeof data.artist === "object"
            ? data.artist?.name
            : data.artist || "Unknown Artist"}
        </p>

        <div className="flex items-center gap-3 mt-1.5">
          <div className="flex items-center gap-1 text-zinc-500 text-[11px] font-mono">
            <span className="material-symbols-outlined text-[12px]">
              calendar_today
            </span>
            <span>
              {data.createdAt ? new Date(data.createdAt).getFullYear() : "--"}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Delete for individual card */}
      <div className="absolute top-2 right-2 opacity-0 pointer-events-none">
        {/* Hidden delete trigger for accessibility or future expansion */}
      </div>
    </motion.div>
  );
};

export default function DashboardAlbums() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("a-z");
  const [selectedAlbums, setSelectedAlbums] = useState([]);
  const [albumToEdit, setAlbumToEdit] = useState(null);
  const navigate = useNavigate();

  const { data: albums, isLoading, refetch } = useAlbums();
  const deleteAlbumMutation = useDeleteAlbum();

  const filteredAlbums = useMemo(() => {
    if (!albums) return [];
    let result = [...albums];

    if (searchTerm) {
      result = result.filter(
        (album) =>
          album.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          ((typeof album.artist === "object"
            ? album.artist?.name
            : album.artist) &&
            (typeof album.artist === "object"
              ? album.artist?.name
              : album.artist
            )
              .toLowerCase()
              .includes(searchTerm.toLowerCase())),
      );
    }

    result.sort((a, b) => {
      if (sortOption === "a-z") return a.name.localeCompare(b.name);
      if (sortOption === "z-a") return b.name.localeCompare(a.name);
      if (sortOption === "newest")
        return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });

    return result;
  }, [albums, searchTerm, sortOption]);

  const handleSelectAlbum = (id) => {
    if (selectedAlbums.includes(id)) {
      setSelectedAlbums(selectedAlbums.filter((aId) => aId !== id));
    } else {
      setSelectedAlbums([...selectedAlbums, id]);
    }
  };

  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const handleBulkDelete = async () => {
    const toastId = toast.loading("Deleting albums...");
    try {
      for (const id of selectedAlbums) {
        await deleteAlbumMutation.mutateAsync(id);
      }
      toast.success("Albums deleted successfully", { id: toastId });
      setSelectedAlbums([]);
    } catch (e) {
      toast.error("Error deleting albums", { id: toastId });
    }
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden relative">
      {/* Header & Toolbar */}
      <div className="sticky top-0 z-30 bg-[#09090d]/90 backdrop-blur-xl border-b border-white/[0.06] pb-5 flex flex-col gap-5">
        {/* Title Section */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Album Portfolio
            </h2>
            <p className="text-zinc-400 font-medium text-sm">
              Managing{" "}
              <span className="font-mono text-amber-400 font-bold">
                {filteredAlbums.length}
              </span>{" "}
              Albums
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/albums/new")}
              className="flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-bold shadow-lg shadow-amber-500/20 transition-all"
            >
              <span className="material-symbols-outlined text-[19px]">add</span>
              <span>Create Album</span>
            </button>
          </div>
        </div>

        {/* Controls Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-full max-w-md group">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-amber-400 transition-colors">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by artist or album..."
              className="w-full h-10 pl-10 pr-4 bg-[#13131b] border border-white/[0.08] rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-all"
            />
          </div>

          {/* Filters & Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {selectedAlbums.length > 0 && (
              <>
                <motion.button
                  type="button"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  onClick={() => setShowBulkDeleteConfirm(true)}
                  className="h-10 px-4 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    delete
                  </span>
                  Delete ({selectedAlbums.length})
                </motion.button>
                <div className="w-px h-6 bg-white/[0.08] mx-1" />
              </>
            )}

            <div className="relative">
              <select
                aria-label="Sort albums"
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
                className="h-10 pl-3 pr-8 rounded-xl bg-[#13131b] border border-white/[0.08] text-zinc-200 text-sm focus:outline-none focus:border-amber-500/60 transition-colors appearance-none cursor-pointer"
              >
                <option value="a-z" className="bg-[#161621] text-white">
                  Name (A-Z)
                </option>
                <option value="z-a" className="bg-[#161621] text-white">
                  Name (Z-A)
                </option>
                <option value="newest" className="bg-[#161621] text-white">
                  Newest First
                </option>
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[18px] pointer-events-none">
                sort
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Grid Content */}
      <div className="flex-1 overflow-y-auto pt-6">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="flex flex-col gap-3">
                <Skeleton className="w-full aspect-square rounded-2xl" />
                <div className="space-y-2">
                  <Skeleton className="w-3/4 h-4" variant="text" />
                  <Skeleton className="w-1/2 h-3" variant="text" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5 pb-20">
            {/* Add New Placeholder Card */}
            <button
              type="button"
              onClick={() => navigate("/admin/albums/new")}
              className="flex flex-col gap-3 group cursor-pointer border-2 border-dashed border-white/[0.12] rounded-2xl hover:border-amber-500/60 hover:bg-amber-500/5 transition-all p-4 items-center justify-center aspect-square"
            >
              <div className="flex flex-col items-center gap-2 text-zinc-400 group-hover:text-amber-400 transition-colors">
                <span className="material-symbols-outlined text-4xl">
                  add_circle
                </span>
                <span className="text-sm font-bold">New Album</span>
              </div>
            </button>

            {filteredAlbums.map((album, index) => (
              <AlbumCard
                key={album._id}
                data={album}
                index={index}
                setAlbumToEdit={setAlbumToEdit}
                onDelete={(id) => deleteAlbumMutation.mutateAsync(id)}
                isSelected={selectedAlbums.includes(album._id)}
                onSelect={handleSelectAlbum}
                navigate={navigate}
              />
            ))}

            {filteredAlbums.length === 0 && (
              <div className="col-span-full py-20 text-center text-zinc-500">
                <p className="text-lg font-bold text-zinc-300">No albums found</p>
                <p className="text-sm mt-1">Try adjusting your filters</p>
              </div>
            )}
          </div>
        )}
      </div>

      {albumToEdit && (
        <EditAlbum
          data={albumToEdit}
          close={() => setAlbumToEdit(null)}
          refreshData={() => refetch()}
        />
      )}

      <ConfirmModal
        isOpen={showBulkDeleteConfirm}
        onClose={() => setShowBulkDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        title="Delete Albums"
        message={`Are you sure you want to delete ${selectedAlbums.length} album(s)? This will also remove associated images.`}
        confirmLabel="Delete All"
      />
    </div>
  );
}
