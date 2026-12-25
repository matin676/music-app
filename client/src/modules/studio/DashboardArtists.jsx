import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useArtists, useDeleteArtist } from "@/hooks/queries";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import EditArtist from "./EditArtist";
import StatsCard from "./StatsCard";
import AdminDataGrid from "./AdminDataGrid";
import { Skeleton } from "@/modules/shared";
import ConfirmModal from "@/modules/shared/ConfirmModal";

export default function DashboardArtists() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("newest");
  const [selectedArtists, setSelectedArtists] = useState([]);
  const [artistToEdit, setArtistToEdit] = useState(null);
  const [artistToDelete, setArtistToDelete] = useState(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { data: artists, isLoading, refetch } = useArtists();
  const deleteArtistMutation = useDeleteArtist();

  const filteredArtists = useMemo(() => {
    if (!artists) return [];
    let result = [...artists];

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter((artist) => artist.name?.toLowerCase().includes(q));
    }

    result.sort((a, b) => {
      if (sortOption === "a-z") return a.name.localeCompare(b.name);
      if (sortOption === "z-a") return b.name.localeCompare(a.name);
      return 0;
    });

    return result;
  }, [artists, searchTerm, sortOption]);

  const totalPages = Math.max(1, Math.ceil(filteredArtists.length / itemsPerPage));
  const displayArtists = filteredArtists.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const stats = useMemo(() => {
    const total = artists?.length || 0;
    const verified = artists?.filter((a) => a.verified).length || 0;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const newThisMonth =
      artists?.filter((a) => new Date(a.createdAt) >= monthStart).length || 0;
    return { total, verified, newThisMonth };
  }, [artists]);

  const handleToggleRow = (id) => {
    setSelectedArtists((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleAll = (checked) => {
    setSelectedArtists(checked ? displayArtists.map((a) => a._id) : []);
  };

  const handleSingleDelete = async () => {
    if (!artistToDelete) return;
    try {
      await deleteArtistMutation.mutateAsync(artistToDelete._id);
      toast.success(`"${artistToDelete.name}" deleted successfully`);
    } catch {
      toast.error("Failed to delete artist");
    } finally {
      setArtistToDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    const toastId = toast.loading("Deleting artists...");
    try {
      for (const id of selectedArtists) {
        await deleteArtistMutation.mutateAsync(id);
      }
      setSelectedArtists([]);
      toast.success("Artists deleted successfully", { id: toastId });
    } catch {
      toast.error("Failed to delete some artists", { id: toastId });
    }
  };

  const handleHeaderSort = (key) => {
    if (key === "artist") {
      setSortOption((prev) => (prev === "a-z" ? "z-a" : "a-z"));
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "artist",
        label: "Artist",
        width: "minmax(14rem, 1.5fr)",
        sortable: true,
        skeleton: () => (
          <div className="flex items-center gap-3 w-full">
            <Skeleton variant="rect" className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 space-y-1.5 min-w-0">
              <Skeleton variant="text" className="w-1/2 h-4" />
              <Skeleton variant="text" className="w-1/4 h-3" />
            </div>
          </div>
        ),
        render: (artist) => (
          <div className="flex items-center gap-3 min-w-0 w-full">
            <img
              src={
                getOptimizedImageUrl(artist.imageURL, { width: 120 }) ||
                "/logo192.png"
              }
              alt={artist.name}
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/10 bg-surface-card"
              loading="lazy"
            />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-semibold text-white truncate group-hover:text-teal-300 transition-colors">
                  {artist.name}
                </span>
                {artist.verified && (
                  <span
                    className="material-symbols-outlined filled text-teal-400 shrink-0 text-[16px]"
                    title="Verified Artist"
                  >
                    verified
                  </span>
                )}
              </div>
              <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                ID {artist._id.slice(-6).toUpperCase()}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "status",
        label: "Status",
        width: "7.5rem",
        skeleton: () => (
          <Skeleton variant="rect" className="w-20 h-5 rounded-full" />
        ),
        render: (artist) =>
          artist.verified ? (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30 uppercase whitespace-nowrap shrink-0">
              Verified
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/5 text-zinc-400 border border-white/8 uppercase whitespace-nowrap shrink-0">
              Standard
            </span>
          ),
      },
      {
        key: "socials",
        label: "Socials",
        width: "7.5rem",
        skeleton: () => <Skeleton variant="text" className="w-16 h-4" />,
        render: (artist) => (
          <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
            {artist.instagram && (
              <a
                href={`https://instagram.com/${artist.instagram}`}
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-white/6 flex items-center justify-center text-zinc-400 hover:text-pink-400 hover:bg-white/12 transition-colors border border-white/8"
                title="Instagram"
              >
                <svg
                  className="w-3.5 h-3.5 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm9.65 1.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
                </svg>
              </a>
            )}
            {artist.twitter && (
              <a
                href={`https://x.com/${artist.twitter}`}
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-white/6 flex items-center justify-center text-zinc-400 hover:text-sky-400 hover:bg-white/12 transition-colors border border-white/8"
                title="X / Twitter"
              >
                <svg
                  className="w-3.5 h-3.5 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M18.244 2H21l-6.56 7.5L22 22h-5.95l-4.66-6.1L6.06 22H3.3l7.01-8.01L2 2h6.1l4.21 5.56L18.244 2Zm-1.04 18h1.65L7.02 3.9H5.25L17.204 20Z" />
                </svg>
              </a>
            )}
            {!artist.instagram && !artist.twitter && (
              <span className="text-xs text-zinc-500">None</span>
            )}
          </div>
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
        render: (artist) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap shrink-0">
            <button
              type="button"
              onClick={() => setArtistToEdit(artist)}
              aria-label={`Edit ${artist.name}`}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-teal-500 hover:text-black text-zinc-300 flex items-center justify-center transition-colors cursor-pointer"
              title="Edit Details"
            >
              <span className="material-symbols-outlined text-[16px]">
                edit
              </span>
            </button>
            <button
              type="button"
              onClick={() => setArtistToDelete(artist)}
              aria-label={`Delete ${artist.name}`}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500 hover:text-white text-zinc-300 flex items-center justify-center transition-colors cursor-pointer"
              title="Delete Artist"
            >
              <span className="material-symbols-outlined text-[16px]">
                delete
              </span>
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <div className="w-full min-w-0 flex flex-col gap-6 pb-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          title="Total Artists"
          value={stats.total}
          icon="groups"
          color="#14b8a6"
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

      <AdminDataGrid
        columns={columns}
        rows={displayArtists}
        isLoading={isLoading}
        selectable
        selectedIds={selectedArtists}
        onToggleRow={handleToggleRow}
        onToggleAll={handleToggleAll}
        onClearSelection={() => setSelectedArtists([])}
        bulkActionLabel="Delete"
        onBulkAction={() => setShowBulkDeleteConfirm(true)}
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search artists..."
        searchAriaLabel="Search artists"
        sortKey={sortOption === "a-z" || sortOption === "z-a" ? "artist" : ""}
        sortDir={sortOption === "z-a" ? "desc" : "asc"}
        onSortChange={handleHeaderSort}
        filtersSlot={
          <select
            aria-label="Sort artists"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="h-10 bg-surface-card border border-white/8 rounded-xl text-zinc-200 px-3 pr-8 text-sm focus:border-teal-500/60 outline-none cursor-pointer"
          >
            <option value="newest" className="bg-surface-card text-white">
              Newest First
            </option>
            <option value="a-z" className="bg-surface-card text-white">
              Name (A-Z)
            </option>
            <option value="z-a" className="bg-surface-card text-white">
              Name (Z-A)
            </option>
          </select>
        }
        toolbarActionsSlot={
          <button
            type="button"
            onClick={() => navigate("/admin/artists/new")}
            className="h-10 px-4 bg-teal-500 hover:bg-teal-400 text-black rounded-xl text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">add</span>
            Add Artist
          </button>
        }
        renderMobileRow={(artist, _idx, { selected, onToggle }) => (
          <div className="flex items-center gap-3 min-w-0">
            <input
              type="checkbox"
              aria-label={`Select ${artist.name}`}
              checked={selected}
              onChange={onToggle}
              className="w-4 h-4 rounded-sm accent-teal-500 shrink-0"
            />
            <img
              src={
                getOptimizedImageUrl(artist.imageURL, { width: 120 }) ||
                "/logo192.png"
              }
              alt={artist.name}
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/10"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {artist.name}
                </p>
                {artist.verified && (
                  <span className="material-symbols-outlined filled text-teal-400 text-[15px] shrink-0">
                    verified
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono tabular-nums text-zinc-500">
                ID {artist._id.slice(-6).toUpperCase()}
              </p>
            </div>
            <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <button
                type="button"
                aria-label={`Edit ${artist.name}`}
                onClick={() => setArtistToEdit(artist)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-teal-500 hover:text-black text-zinc-300 flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[16px]">
                  edit
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete ${artist.name}`}
                onClick={() => setArtistToDelete(artist)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500 hover:text-white text-zinc-300 flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[16px]">
                  delete
                </span>
              </button>
            </div>
          </div>
        )}
        pagination={{
          page: currentPage,
          totalPages,
          totalItems: filteredArtists.length,
          pageSize: itemsPerPage,
          itemLabel: "artists",
          onPageChange: setCurrentPage,
        }}
        emptyTitle="No artists found matching your search"
        emptySubtitle="Try another keyword or add a new artist."
      />

      {artistToEdit && (
        <EditArtist
          data={artistToEdit}
          close={() => setArtistToEdit(null)}
          refreshData={() => refetch()}
        />
      )}

      <ConfirmModal
        isOpen={!!artistToDelete}
        onClose={() => setArtistToDelete(null)}
        onConfirm={handleSingleDelete}
        title="Delete Artist"
        message={`Are you sure you want to delete "${artistToDelete?.name || ""}"? This will also remove the artist image.`}
        confirmLabel="Delete"
      />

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
