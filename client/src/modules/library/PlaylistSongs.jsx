import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";

import SEO from "@/modules/shared/SEO";
import ConfirmModal from "@/modules/shared/ConfirmModal";
import TrackRow from "@/modules/catalog/TrackRow";
import TrackListHeader from "@/modules/catalog/TrackListHeader";
import EditPlaylist from "./EditPlaylist";
import OfflineButton from "@/modules/library/OfflineButton";
import {
  usePlaylist,
  useSharedPlaylist,
  useRemoveSongFromPlaylist,
  useDeletePlaylist,
  useGenerateShareLink,
  useRevokeShareLink,
} from "@/hooks/queries/usePlaylistsQuery";
import { useOfflinePlaylist } from "@/modules/library/useOfflinePlaylist";
import { useSongDurations } from "@/hooks/useSongDurations";
import usePlayerStore from "@/stores/usePlayerStore";
import useUserStore from "@/stores/useUserStore";
import PageTransition from "@/modules/shared/PageTransition";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { useArtworkAmbience } from "@/utils/artworkAmbience";
import { EXPRESSIVE_SPRING } from "@/utils/motion";
import {
  HeroSkeleton,
  SongRowSkeleton,
} from "@/modules/shared/Skeleton";

export default function PlaylistSongs({ isShared = false }) {
  const { id, shareId } = useParams();
  const navigate = useNavigate();

  const user = useUserStore((s) => s.user);
  const play = usePlayerStore((s) => s.play);
  const addToQueue = usePlayerStore((s) => s.addToQueue);

  const [songToRemove, setSongToRemove] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const privateQuery = usePlaylist(!isShared ? id : null, {
    enabled: !isShared && !!id,
  });
  const sharedQuery = useSharedPlaylist(isShared ? shareId : null, {
    enabled: isShared && !!shareId,
  });

  const activeQuery = isShared ? sharedQuery : privateQuery;
  const selectedPlaylist = activeQuery.data;
  const isLoading = activeQuery.isLoading;
  const isError = activeQuery.isError;
  const { glowRgba } = useArtworkAmbience(selectedPlaylist?.imageURL);

  const removeSongMutation = useRemoveSongFromPlaylist();
  const deletePlaylistMutation = useDeletePlaylist();
  const generateShareMutation = useGenerateShareLink();
  const revokeShareMutation = useRevokeShareLink();

  const isOwner = useMemo(() => {
    if (isShared || !selectedPlaylist || !user?._id) return false;
    const ownerId =
      typeof selectedPlaylist.user === "object"
        ? selectedPlaylist.user?._id
        : selectedPlaylist.user;
    return String(ownerId) === String(user._id);
  }, [isShared, selectedPlaylist, user?._id]);

  const rawSongs = useMemo(() => {
    if (!selectedPlaylist?.songs) return [];
    return selectedPlaylist.songs
      .map((item) => {
        const songDetails = item.songId;
        if (!songDetails || typeof songDetails !== "object") return null;
        return {
          ...songDetails,
          addedAt: item.addedAt,
        };
      })
      .filter(Boolean);
  }, [selectedPlaylist]);

  const selectedSongs = useSongDurations(rawSongs);

  const offline = useOfflinePlaylist(
    selectedPlaylist?._id,
    selectedPlaylist ? { ...selectedPlaylist, songs: selectedSongs } : null,
  );

  const totalDuration = useMemo(() => {
    const secs = selectedSongs.reduce((acc, s) => acc + (s.duration || 0), 0);
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins} min ${rem} sec`;
  }, [selectedSongs]);

  const handlePlayAll = () => {
    if (selectedSongs.length > 0) {
      play(selectedSongs[0], selectedSongs, 0);
    }
  };

  const handleShuffle = () => {
    if (selectedSongs.length > 0) {
      const shuffled = [...selectedSongs].sort(() => Math.random() - 0.5);
      play(shuffled[0], shuffled, 0);
    }
  };

  const handleQueueAll = () => {
    if (selectedSongs.length === 0) return;
    selectedSongs.forEach((s) => addToQueue(s));
    toast.success(`Queued ${selectedSongs.length} tracks`);
  };

  const handleCopyShareLink = async () => {
    try {
      if (selectedPlaylist?.shareId) {
        const url = `${window.location.origin}/playlist/share/${selectedPlaylist.shareId}`;
        await navigator.clipboard.writeText(url);
        toast.success("Share link copied");
        return;
      }
      if (!selectedPlaylist?._id) return;
      const res = await generateShareMutation.mutateAsync(selectedPlaylist._id);
      const token = res?.shareId || res?.playlist?.shareId;
      if (token) {
        const url = `${window.location.origin}/playlist/share/${token}`;
        await navigator.clipboard.writeText(url);
        toast.success("Share link generated and copied");
      }
    } catch {
      toast.error("Failed to create share link");
    }
  };

  const handleRevokeShare = async () => {
    if (!selectedPlaylist?._id) return;
    try {
      await revokeShareMutation.mutateAsync(selectedPlaylist._id);
    } catch {
      // handled by mutation
    }
  };

  const handleDeletePlaylist = async () => {
    if (!selectedPlaylist?._id) return;
    try {
      await deletePlaylistMutation.mutateAsync(selectedPlaylist._id);
      navigate("/userprofile", { replace: true });
    } catch {
      // handled by mutation
    }
  };

  if (isLoading) {
    return (
      <PageTransition>
        <div className="p-6 md:p-10 space-y-8 bg-black min-h-full">
          <HeroSkeleton />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <SongRowSkeleton key={i} />
            ))}
          </div>
        </div>
      </PageTransition>
    );
  }

  if (isError || !selectedPlaylist) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-400 gap-3 bg-black p-6 text-center">
        <span className="material-symbols-outlined text-6xl opacity-40">
          queue_music
        </span>
        <h2 className="font-display text-xl font-bold text-white">
          Playlist unavailable
        </h2>
        <p className="text-sm text-zinc-500 max-w-sm">
          This playlist may have been deleted or its share link was revoked.
        </p>
        <button
          onClick={() => navigate("/")}
          className="mt-2 px-5 py-2 rounded-full bg-teal-500 text-black font-bold text-sm cursor-pointer"
        >
          Go Home
        </button>
      </div>
    );
  }

  return (
    <PageTransition>
      <SEO
        title={selectedPlaylist.name || "Playlist"}
        description={
          selectedPlaylist.description ||
          "Discover and play the tracks in this playlist on Apna Player."
        }
        image={selectedPlaylist.imageURL}
      />

      <div className="min-h-full bg-black p-6 md:p-10 pb-20 max-w-7xl mx-auto">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="mb-5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface-card hover:bg-surface-high border border-white/8 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">
            arrow_back
          </span>
          Back
        </button>
        {/* Header */}
        <div
          style={{
            backgroundImage: `radial-gradient(circle at 12% 20%, ${glowRgba(0.2)} 0%, rgba(9,9,11, 0.96) 62%)`,
          }}
          className="flex flex-col md:flex-row items-start md:items-end gap-6 md:gap-8 p-6 md:p-8 rounded-[28px] bg-surface-low border border-white/8 shadow-2xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={EXPRESSIVE_SPRING}
            className="w-44 h-44 md:w-56 md:h-56 rounded-[22px] overflow-hidden shadow-2xl border border-white/12 shrink-0 bg-surface-card"
          >
            <img
              src={
                getOptimizedImageUrl(selectedPlaylist.imageURL, { width: 500 }) ||
                "/logo512.png"
              }
              alt={`${selectedPlaylist.name} playlist cover`}
              className="w-full h-full object-cover"
            />
          </motion.div>

          <div className="flex flex-col gap-3 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
                {selectedPlaylist.isPublic ? "Public Playlist" : "Private Playlist"}
              </span>
              {selectedPlaylist.shareId && (
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Shared Link Active
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl md:text-5xl font-extrabold text-white tracking-tight truncate">
              {selectedPlaylist.name}
            </h1>

            {selectedPlaylist.description && (
              <p className="text-sm text-zinc-400 max-w-2xl">
                {selectedPlaylist.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400 font-mono">
              <span>{selectedSongs.length} songs</span>
              <span>•</span>
              <span>{totalDuration}</span>
              {selectedPlaylist.createdAt && (
                <>
                  <span>•</span>
                  <span>
                    Created{" "}
                    {new Date(selectedPlaylist.createdAt).toLocaleDateString()}
                  </span>
                </>
              )}
            </div>

            {/* Action bar */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePlayAll}
                disabled={selectedSongs.length === 0}
                className="h-11 px-6 rounded-full bg-teal-500 hover:bg-teal-400 text-black font-bold text-sm flex items-center gap-2 shadow-[0_6px_26px_rgba(20,184,166,0.34)] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined filled text-[22px]">
                  play_arrow
                </span>
                Play All
              </button>

              <button
                type="button"
                onClick={handleShuffle}
                disabled={selectedSongs.length < 2}
                className="h-11 px-4 rounded-full bg-surface-card hover:bg-surface-high border border-white/10 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  shuffle
                </span>
                Shuffle
              </button>

              <button
                type="button"
                onClick={handleQueueAll}
                disabled={selectedSongs.length === 0}
                className="h-11 px-4 rounded-full bg-surface-card hover:bg-surface-high border border-white/8 text-zinc-200 text-sm font-medium flex items-center gap-2 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  playlist_add
                </span>
                Queue
              </button>

              <OfflineButton
                isOffline={offline.isOffline}
                isDownloading={offline.isDownloading}
                progress={offline.progress}
                onDownload={offline.download}
                onRemove={offline.remove}
                isSupported={offline.isSupported}
              />

              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowEditModal(true)}
                    className="h-11 px-4 rounded-full bg-white/4 hover:bg-white/10 border border-white/8 text-zinc-200 text-sm font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      edit
                    </span>
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="h-11 px-4 rounded-full bg-white/4 hover:bg-white/10 border border-white/8 text-zinc-200 text-sm font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      share
                    </span>
                    {selectedPlaylist.shareId ? "Copy Share Link" : "Share"}
                  </button>

                  {selectedPlaylist.shareId && (
                    <button
                      type="button"
                      onClick={handleRevokeShare}
                      className="h-11 px-4 rounded-full bg-white/4 hover:bg-red-500/15 border border-white/8 text-zinc-400 hover:text-red-400 text-xs font-medium transition-colors"
                    >
                      Revoke Link
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    aria-label="Delete playlist"
                    className="w-11 h-11 rounded-full bg-white/4 hover:bg-red-500/20 border border-white/8 text-zinc-400 hover:text-red-400 flex items-center justify-center transition-colors"
                    title="Delete playlist"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      delete
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Song List */}
        <div className="mt-6">
          {selectedSongs.length > 0 ? (
            <div
              className={`track-list-scope track-list-scope--with-album ${
                isOwner ? "track-list-scope--with-extra" : ""
              }`}
            >
              <TrackListHeader showAlbum className="mb-1" />

              <div className="flex flex-col">
                {selectedSongs.map((song, index) => (
                  <TrackRow
                    key={`${song._id}-${index}`}
                    song={song}
                    index={index}
                    showAlbum
                    onPlay={() => play(song, selectedSongs, index)}
                    rightSlot={
                      isOwner ? (
                        <button
                          type="button"
                          aria-label={`Remove ${song.name} from playlist`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSongToRemove(song);
                          }}
                          className="more-btn hover:text-red-400 hover:bg-red-500/10"
                          title="Remove from playlist"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            remove_circle_outline
                          </span>
                        </button>
                      ) : null
                    }
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-zinc-400 text-center">
              <span className="material-symbols-outlined text-5xl opacity-35 mb-3">
                queue_music
              </span>
              <p className="text-white font-semibold mb-1">
                This playlist is empty
              </p>
              <p className="text-sm text-zinc-500 mb-4">
                Use the + button on any track to add songs here.
              </p>
              <button
                onClick={() => navigate("/browse")}
                className="px-5 py-2 rounded-full bg-white/8 hover:bg-white/[0.14] text-white text-sm font-semibold transition-colors"
              >
                Browse Music
              </button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showEditModal && (
          <EditPlaylist
            data={selectedPlaylist}
            refreshData={() => activeQuery.refetch()}
            closeModal={() => setShowEditModal(false)}
          />
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={!!songToRemove}
        onClose={() => setSongToRemove(null)}
        onConfirm={() => {
          if (songToRemove && selectedPlaylist?._id) {
            removeSongMutation.mutate({
              playlistId: selectedPlaylist._id,
              songId: songToRemove._id,
            });
          }
          setSongToRemove(null);
        }}
        title="Remove Song"
        message={`Remove "${songToRemove?.name || "this song"}" from the playlist?`}
        confirmLabel="Remove"
        variant="warning"
      />

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeletePlaylist}
        title="Delete Playlist"
        message={`Permanently delete "${selectedPlaylist.name}"? This cannot be undone.`}
        confirmLabel="Delete Playlist"
        variant="danger"
      />
    </PageTransition>
  );
}
