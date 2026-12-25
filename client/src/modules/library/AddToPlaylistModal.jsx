import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { usePlaylists, useAddSongToPlaylist } from "@/hooks/queries";
import { MODAL_OVERLAY_VARIANTS, MODAL_CARD_VARIANTS } from "@/utils/motion";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

export default function AddToPlaylistModal({ song, closeModal }) {
  const navigate = useNavigate();
  const { data: allPlaylists = [] } = usePlaylists();
  const addSongMutation = useAddSongToPlaylist();
  const [searchTerm, setSearchTerm] = useState("");
  const [addingTo, setAddingTo] = useState(null);

  if (!song) return null;

  const handleAddToPlaylist = async (playlistId) => {
    if (addingTo) return;
    setAddingTo(playlistId);
    try {
      await addSongMutation.mutateAsync({ playlistId, songId: song._id });
      closeModal();
    } catch (error) {
      toast.error(error?.message || "Failed to add song");
    } finally {
      setAddingTo(null);
    }
  };

  const handleCreateNew = () => {
    closeModal();
    navigate("/library/newPlaylist");
  };

  const filteredPlaylists = allPlaylists.filter((pl) =>
    (pl.name || "").toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="modal-overlay"
        variants={MODAL_OVERLAY_VARIANTS}
        initial="initial"
        animate="animate"
        exit="exit"
        onClick={closeModal}
      >
        <motion.div
          className="modal-container"
          variants={MODAL_CARD_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Add song to playlist"
        >
          <div className="modal-header">
            <h2 className="modal-title">Add to Playlist</h2>
            <button
              type="button"
              className="close-btn"
              onClick={closeModal}
              aria-label="Close modal"
            >
              <span className="material-symbols-outlined text-[18px]">
                close
              </span>
            </button>
          </div>

          <div className="modal-search">
            <span className="material-symbols-outlined search-icon">search</span>
            <input
              type="text"
              placeholder="Filter your playlists..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="create-new-btn"
            onClick={handleCreateNew}
          >
            <div className="create-icon">
              <span className="material-symbols-outlined">add</span>
            </div>
            <span>Create New Playlist</span>
          </button>

          <div className="playlists-list custom-scrollbar">
            {filteredPlaylists.map((pl) => {
              const isAdded = pl.songs?.some((item) => {
                const entryId =
                  typeof item.songId === "object"
                    ? item.songId?._id
                    : item.songId;
                return String(entryId) === String(song._id);
              });
              const isLoading = addingTo === pl._id;

              return (
                <button
                  key={pl._id}
                  type="button"
                  disabled={isAdded || isLoading}
                  onClick={() => handleAddToPlaylist(pl._id)}
                  className={`playlist-item w-full text-left ${
                    isAdded ? "added opacity-60 cursor-default" : "cursor-pointer"
                  }`}
                >
                  <img
                    src={
                      getOptimizedImageUrl(pl.imageURL, { width: 100 }) ||
                      "/logo512.png"
                    }
                    alt={pl.name}
                    className="playlist-thumb"
                  />
                  <div className="playlist-info">
                    <span className="playlist-name">{pl.name}</span>
                    <span className="playlist-count">
                      {pl.songs?.length || 0} songs
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-lg text-teal-400">
                    {isLoading ? "hourglass_top" : isAdded ? "check" : "add"}
                  </span>
                </button>
              );
            })}

            {filteredPlaylists.length === 0 && (
              <p className="text-center text-xs text-zinc-500 py-6">
                No playlists found. Create one above!
              </p>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
}
