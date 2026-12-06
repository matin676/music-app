import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAlbum } from "@/hooks/queries/useAlbumsQuery";
import { useDeleteAlbum } from "@/hooks/queries";
import { useSongs } from "@/hooks/queries";
import { useSongDurations } from "@/hooks/useSongDurations";
import usePlayerStore from "@/stores/usePlayerStore";
import TrackRow from "@/modules/catalog/TrackRow";
import EditAlbum from "./EditAlbum";
import ConfirmModal from "@/modules/shared/ConfirmModal";
import {
  HeroSkeleton,
  SongRowSkeleton,
} from "@/modules/shared/Skeleton";

const AdminAlbumDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const play = usePlayerStore((state) => state.play);

  const { data: album, isLoading: albumLoading, refetch } = useAlbum(id);
  const deleteAlbumMutation = useDeleteAlbum();
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const songParams = useMemo(() => ({ limit: 200 }), []);
  const { data: allSongs = [], isLoading: songsLoading } = useSongs(songParams);

  const albumSongs = useMemo(() => {
    if (!album || !allSongs) return [];
    return allSongs.filter((song) => {
      if (!song.album) return false;
      if (typeof song.album === "object") {
        return song.album._id === id || song.album.name === album.name;
      }
      return song.album === id || song.album === album.name;
    });
  }, [allSongs, id, album]);

  const albumSongsWithDuration = useSongDurations(albumSongs);

  const totalDuration = useMemo(() => {
    const totalSeconds = albumSongsWithDuration.reduce(
      (sum, s) => sum + (s.duration || 0),
      0,
    );
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${mins} min ${secs} sec`;
  }, [albumSongsWithDuration]);

  const handlePlaySong = (song) => {
    const idx = albumSongs.findIndex((s) => s._id === song._id);
    play(song, albumSongs, idx >= 0 ? idx : 0);
  };

  if (albumLoading || songsLoading) {
    return (
      <div className="p-4 sm:p-8 space-y-8 bg-[#09090d] min-h-screen text-white">
        <HeroSkeleton />
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <SongRowSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-400 py-20">
        <span className="material-symbols-outlined text-6xl opacity-40 mb-4">
          album
        </span>
        <p className="text-white font-semibold">Album not found</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 px-5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-amber-400 text-sm font-semibold transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col min-h-screen bg-[#09090d] text-white"
    >
      {/* Header / Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 mb-6">
        <button
          type="button"
          onClick={() => navigate("/admin/albums")}
          className="hover:text-amber-400 transition-colors"
        >
          Albums
        </button>
        <span className="material-symbols-outlined text-xs">chevron_right</span>
        <span className="text-white truncate font-semibold">{album.name}</span>
      </div>

      <div className="flex flex-col md:flex-row gap-6 md:gap-8 mb-8">
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-48 md:w-60 aspect-square rounded-2xl overflow-hidden shadow-2xl shadow-black/60 border border-white/[0.08] shrink-0 bg-[#13131b]"
        >
          <img
            src={album.imageURL || "/logo512.png"}
            alt={album.name}
            className="w-full h-full object-cover"
          />
        </motion.div>

        <div className="flex flex-col justify-end gap-2.5 min-w-0">
          <span className="text-amber-400 font-bold uppercase tracking-widest text-[11px] font-mono">
            Album Profile
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white truncate">
            {album.name}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-zinc-400 font-medium">
            <span className="text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
              Studio Release
            </span>
            <div className="flex items-center gap-1 text-zinc-200">
              <span className="material-symbols-outlined text-sm text-zinc-400">
                person
              </span>
              <span>
                {(typeof album.artist === "object"
                  ? album.artist?.name
                  : album.artist) || "Various Artists"}
              </span>
            </div>
            {album.releaseYear && (
              <>
                <span>•</span>
                <span className="font-mono">{album.releaseYear}</span>
              </>
            )}
            <span>•</span>
            <span className="font-mono">{albumSongs.length} Tracks</span>
            <span>•</span>
            <span className="font-mono">{totalDuration}</span>
          </div>
          {album.description && (
            <p className="text-sm text-zinc-400 max-w-2xl mt-1 leading-relaxed">
              {album.description}
            </p>
          )}
        </div>
      </div>

      {/* Actions Bar */}
      <div className="flex items-center gap-3 py-5 border-t border-white/[0.06] mb-2">
        <button
          type="button"
          aria-label="Play album"
          onClick={() => play(albumSongs[0], albumSongs, 0)}
          disabled={albumSongs.length === 0}
          className="h-11 px-6 rounded-full bg-amber-500 hover:bg-amber-400 flex items-center justify-center gap-2 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 hover:scale-[1.02] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-xl filled">
            play_arrow
          </span>
          Play All
        </button>
        <button
          type="button"
          aria-label="Edit album"
          onClick={() => setShowEditModal(true)}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-white/[0.05] border border-white/[0.08] text-zinc-300 hover:text-amber-400 hover:border-amber-500/40 transition-all"
        >
          <span className="material-symbols-outlined text-[19px]">edit</span>
        </button>
        <button
          type="button"
          aria-label="Delete album"
          onClick={() => setShowDeleteModal(true)}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-white/[0.05] border border-white/[0.08] text-zinc-300 hover:text-red-400 hover:bg-red-500/15 hover:border-red-500/30 transition-all"
        >
          <span className="material-symbols-outlined text-[19px]">delete</span>
        </button>
      </div>

      {/* Tracks List */}
      <div className="flex flex-col gap-1">
        <div className="grid grid-cols-[auto_1fr_auto] md:grid-cols-[auto_1fr_1fr_auto] gap-4 px-4 py-2.5 text-[11px] uppercase font-bold text-zinc-500 border-b border-white/[0.06] tracking-wider">
          <span className="w-8 text-center">#</span>
          <span>Title</span>
          <span className="hidden md:block">Moods</span>
          <span className="text-right">Dur</span>
        </div>

        <div className="mt-2">
          {albumSongsWithDuration.map((song, index) => (
            <TrackRow
              key={song._id}
              song={song}
              index={index}
              showArtist={false}
              onPlay={() => handlePlaySong(song)}
            />
          ))}
          {albumSongsWithDuration.length === 0 && (
            <div className="py-16 text-center text-zinc-500 text-sm">
              No songs found in this album yet.
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <EditAlbum
          data={album}
          close={() => setShowEditModal(false)}
          refreshData={() => refetch()}
        />
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={async () => {
          await deleteAlbumMutation.mutateAsync(id);
          navigate("/admin/albums");
        }}
        title="Delete Album"
        message={`Are you sure you want to delete "${album.name}"?`}
        confirmLabel="Delete"
      />
    </motion.div>
  );
};

export default AdminAlbumDetails;
