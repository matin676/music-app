import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAlbums, useDeleteAlbum } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import EditAlbum from "./EditAlbum";
import AdminDataGrid from "./AdminDataGrid";
import { Skeleton } from "@/modules/shared";
import ConfirmModal from "@/modules/shared/ConfirmModal";

const getArtistName = (album) =>
  typeof album?.artist === "object"
    ? album.artist?.name || "Unknown Artist"
    : album?.artist || "Unknown Artist";

export default function DashboardAlbums() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("a-z");
  const [viewMode, setViewMode] = useState("table"); // "table" | "grid"
  const [selectedAlbums, setSelectedAlbums] = useState([]);
  const [albumToEdit, setAlbumToEdit] = useState(null);
  const [albumToDelete, setAlbumToDelete] = useState(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const { data: albums, isLoading, refetch } = useAlbums();
  const deleteAlbumMutation = useDeleteAlbum();

  const filteredAlbums = useMemo(() => {
    if (!albums) return [];
    let result = [...albums];

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (album) =>
          album.name?.toLowerCase().includes(q) ||
          getArtistName(album).toLowerCase().includes(q),
      );
    }

    result.sort((a, b) => {
      if (sortOption === "a-z") return a.name.localeCompare(b.name);
      if (sortOption === "z-a") return b.name.localeCompare(a.name);
      if (sortOption === "newest")
        return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortOption === "oldest")
        return new Date(a.createdAt) - new Date(b.createdAt);
      return 0;
    });

    return result;
  }, [albums, searchTerm, sortOption]);

  const handleToggleRow = (id) => {
    setSelectedAlbums((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleAll = (checked) => {
    setSelectedAlbums(checked ? filteredAlbums.map((a) => a._id) : []);
  };

  const handleSingleDelete = async () => {
    if (!albumToDelete) return;
    try {
      await deleteAlbumMutation.mutateAsync(albumToDelete._id);
      toast.success(`"${albumToDelete.name}" deleted successfully`);
    } catch {
      toast.error("Failed to delete album");
    } finally {
      setAlbumToDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    const toastId = toast.loading("Deleting albums...");
    try {
      for (const id of selectedAlbums) {
        await deleteAlbumMutation.mutateAsync(id);
      }
      toast.success("Albums deleted successfully", { id: toastId });
      setSelectedAlbums([]);
    } catch {
      toast.error("Error deleting albums", { id: toastId });
    }
  };

  const handleHeaderSort = (key) => {
    if (key === "album") {
      setSortOption((prev) => (prev === "a-z" ? "z-a" : "a-z"));
    } else if (key === "year") {
      setSortOption((prev) => (prev === "newest" ? "oldest" : "newest"));
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "album",
        label: "Album",
        width: "minmax(14rem, 1.5fr)",
        sortable: true,
        skeleton: () => (
          <div className="flex items-center gap-3 w-full">
            <Skeleton variant="rect" className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton variant="text" className="w-3/5 h-4" />
              <Skeleton variant="text" className="w-2/5 h-3" />
            </div>
          </div>
        ),
        render: (album) => (
          <div className="flex items-center gap-3 min-w-0 w-full">
            <img
              src={
                getOptimizedImageUrl(album.imageURL, { width: 140 }) ||
                "/logo512.png"
              }
              alt={album.name}
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/10 bg-surface-card"
              loading="lazy"
            />
            <div className="flex flex-col min-w-0">
              <button
                type="button"
                onClick={() => navigate(`/admin/albums/${album._id}`)}
                className="text-left text-sm font-semibold text-white truncate hover:text-teal-300 transition-colors cursor-pointer"
                title={album.name}
              >
                {album.name}
              </button>
              <span className="text-xs text-zinc-400 truncate">
                {getArtistName(album)}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "year",
        label: "Released",
        width: "6.5rem",
        align: "right",
        sortable: true,
        skeleton: () => <Skeleton variant="text" className="w-12 h-3.5" />,
        render: (album) => (
          <span className="text-xs font-mono tabular-nums text-zinc-400 whitespace-nowrap">
            {album.createdAt ? new Date(album.createdAt).getFullYear() : "--"}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Actions",
        width: "7.5rem",
        align: "right",
        skeleton: () => (
          <div className="flex gap-1.5">
            <Skeleton variant="rect" className="w-8 h-8 rounded-lg" />
            <Skeleton variant="rect" className="w-8 h-8 rounded-lg" />
            <Skeleton variant="rect" className="w-8 h-8 rounded-lg" />
          </div>
        ),
        render: (album) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap shrink-0">
            <button
              type="button"
              aria-label={`Open ${album.name}`}
              onClick={() => navigate(`/admin/albums/${album._id}`)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/12 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Inspect Tracks"
            >
              <span className="material-symbols-outlined text-[17px]">
                open_in_new
              </span>
            </button>
            <button
              type="button"
              aria-label={`Edit ${album.name}`}
              onClick={() => setAlbumToEdit(album)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-teal-500 text-zinc-300 hover:text-black flex items-center justify-center transition-colors cursor-pointer"
              title="Edit Album"
            >
              <span className="material-symbols-outlined text-[17px]">
                edit
              </span>
            </button>
            <button
              type="button"
              aria-label={`Delete ${album.name}`}
              onClick={() => setAlbumToDelete(album)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Delete Album"
            >
              <span className="material-symbols-outlined text-[17px]">
                delete
              </span>
            </button>
          </div>
        ),
      },
    ],
    [navigate],
  );

  return (
    <div className="w-full min-w-0 flex flex-col gap-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Album Portfolio
          </h2>
          <p className="text-zinc-400 text-sm mt-0.5">
            Managing{" "}
            <span className="font-mono tabular-nums text-teal-400 font-bold">
              {filteredAlbums.length}
            </span>{" "}
            albums
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-surface-low border border-white/8">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === "table"
                ? "bg-teal-500 text-black"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              table_rows
            </span>
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === "grid"
                ? "bg-teal-500 text-black"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              grid_view
            </span>
            Grid
          </button>
        </div>
      </div>

      {viewMode === "table" ? (
        <AdminDataGrid
          columns={columns}
          rows={filteredAlbums}
          isLoading={isLoading}
          selectable
          selectedIds={selectedAlbums}
          onToggleRow={handleToggleRow}
          onToggleAll={handleToggleAll}
          onClearSelection={() => setSelectedAlbums([])}
          bulkActionLabel="Delete"
          onBulkAction={() => setShowBulkDeleteConfirm(true)}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search by album or artist..."
          searchAriaLabel="Search albums"
          sortKey={
            sortOption === "a-z" || sortOption === "z-a"
              ? "album"
              : sortOption === "newest" || sortOption === "oldest"
                ? "year"
                : ""
          }
          sortDir={
            sortOption === "z-a" || sortOption === "newest" ? "desc" : "asc"
          }
          onSortChange={handleHeaderSort}
          filtersSlot={
            <select
              aria-label="Sort albums"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="h-10 pl-3 pr-8 rounded-xl bg-surface-card border border-white/8 text-zinc-200 text-sm focus:outline-none focus:border-teal-500/60 cursor-pointer"
            >
              <option value="a-z" className="bg-surface-card text-white">
                Name (A-Z)
              </option>
              <option value="z-a" className="bg-surface-card text-white">
                Name (Z-A)
              </option>
              <option value="newest" className="bg-surface-card text-white">
                Newest First
              </option>
              <option value="oldest" className="bg-surface-card text-white">
                Oldest First
              </option>
            </select>
          }
          toolbarActionsSlot={
            <button
              type="button"
              onClick={() => navigate("/admin/albums/new")}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-black text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px]">add</span>
              <span>Create Album</span>
            </button>
          }
          renderMobileRow={(album, _idx, { selected, onToggle }) => (
            <div className="flex items-center gap-3 min-w-0">
              <input
                type="checkbox"
                aria-label={`Select ${album.name}`}
                checked={selected}
                onChange={onToggle}
                className="w-4 h-4 rounded-sm accent-teal-500 shrink-0"
              />
              <img
                src={
                  getOptimizedImageUrl(album.imageURL, { width: 120 }) ||
                  "/logo512.png"
                }
                alt={album.name}
                className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/10"
              />
              <div className="flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => navigate(`/admin/albums/${album._id}`)}
                  className="text-left text-sm font-semibold text-white truncate block w-full"
                >
                  {album.name}
                </button>
                <p className="text-xs text-zinc-400 truncate">
                  {getArtistName(album)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <button
                  type="button"
                  aria-label={`Edit ${album.name}`}
                  onClick={() => setAlbumToEdit(album)}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-teal-500 hover:text-black text-zinc-300 flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[17px]">
                    edit
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${album.name}`}
                  onClick={() => setAlbumToDelete(album)}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500 hover:text-white text-zinc-300 flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[17px]">
                    delete
                  </span>
                </button>
              </div>
            </div>
          )}
          emptyIcon="album"
          emptyTitle="No albums found"
          emptySubtitle="Try adjusting your search query or create a new album."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <button
            type="button"
            onClick={() => navigate("/admin/albums/new")}
            className="flex flex-col gap-2 cursor-pointer border-2 border-dashed border-white/12 rounded-2xl hover:border-teal-500/60 hover:bg-teal-500/5 transition-all p-4 items-center justify-center aspect-square text-zinc-400 hover:text-teal-400"
          >
            <span className="material-symbols-outlined text-4xl">
              add_circle
            </span>
            <span className="text-sm font-bold">New Album</span>
          </button>

          {filteredAlbums.map((album) => {
            const selected = selectedAlbums.includes(album._id);
            return (
              <div
                key={album._id}
                className={`group flex flex-col gap-2.5 p-2.5 rounded-2xl border transition-colors ${
                  selected
                    ? "border-teal-500/50 bg-teal-500/10"
                    : "bg-surface-low hover:bg-surface-card border-white/8"
                }`}
              >
                <button
                  type="button"
                  onClick={() => navigate(`/admin/albums/${album._id}`)}
                  className="relative aspect-square rounded-xl overflow-hidden bg-surface-card cursor-pointer"
                >
                  <img
                    src={
                      getOptimizedImageUrl(album.imageURL, { width: 400 }) ||
                      "/logo512.png"
                    }
                    alt={album.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </button>
                <div className="flex items-start justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {album.name}
                    </p>
                    <p className="text-xs text-zinc-400 truncate">
                      {getArtistName(album)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Edit ${album.name}`}
                    onClick={() => setAlbumToEdit(album)}
                    className="w-7 h-7 rounded-lg text-zinc-400 hover:text-teal-400 hover:bg-white/8 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      edit
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {albumToEdit && (
        <EditAlbum
          data={albumToEdit}
          close={() => setAlbumToEdit(null)}
          refreshData={() => refetch()}
        />
      )}

      <ConfirmModal
        isOpen={!!albumToDelete}
        onClose={() => setAlbumToDelete(null)}
        onConfirm={handleSingleDelete}
        title="Delete Album"
        message={`Are you sure you want to delete "${albumToDelete?.name || ""}"?`}
        confirmLabel="Delete"
      />

      <ConfirmModal
        isOpen={showBulkDeleteConfirm}
        onClose={() => setShowBulkDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        title="Delete Albums"
        message={`Are you sure you want to delete ${selectedAlbums.length} album(s)?`}
        confirmLabel="Delete All"
      />
    </div>
  );
}
