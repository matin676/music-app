import { memo } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { displayAlbum, displayArtist } from "@/utils/displayUtils";
import usePlayerStore from "@/stores/usePlayerStore";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import ProgressiveImage from "@/modules/shared/ProgressiveImage";
import ArtistLinks from "./ArtistLinks";

const formatDuration = (seconds) => {
  if (!seconds || seconds <= 0) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const TrackRow = ({
  song,
  index,
  showAlbum = false,
  showArtist = true,
  onPlay,
  rightSlot = null,
}) => {
  const play = usePlayerStore((state) => state.play);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const { isSongLiked, toggleLikeSong, requestPlaylistPicker } =
    useLibraryActions();

  const isCurrentSong = currentSong?._id === song._id;
  const isLiked = isSongLiked(song._id);

  const handlePlay = () => {
    if (onPlay) onPlay();
    else play(song, [song], 0);
  };

  return (
    <motion.div
      className={`track-row ${isCurrentSong ? "playing" : ""}`}
      onClick={handlePlay}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handlePlay();
        }
      }}
      tabIndex={0}
      role="row"
      aria-label={`${song.name} by ${displayArtist(song)}`}
    >
      <div className="track-index">
        {isCurrentSong && isPlaying ? (
          <div className="flex gap-0.5 items-end h-3.5" aria-hidden="true">
            <div className="w-0.5 h-full bg-teal-400 rounded-full animate-eq-1" />
            <div className="w-0.5 h-full bg-teal-400 rounded-full animate-eq-2" />
            <div className="w-0.5 h-full bg-teal-400 rounded-full animate-eq-3" />
          </div>
        ) : (
          <>
            <span className="index-number">{index + 1}</span>
            <span className="material-symbols-outlined play-icon">
              play_arrow
            </span>
          </>
        )}
      </div>

      <div className="track-info">
        <ProgressiveImage
          src={song.imageURL}
          width={120}
          alt={`${song.name} by ${displayArtist(song)} cover art`}
          wrapperClassName="track-thumbnail shrink-0"
        />
        <div className="track-details">
          <h4 className={`track-title ${isCurrentSong ? "active" : ""}`}>
            {song.name}
          </h4>
          {showArtist && (
            <div className="track-artist">
              <ArtistLinks song={song} />
            </div>
          )}
        </div>
      </div>

      {showAlbum && (
        <div className="track-album hidden md:block">
          <span>{displayAlbum(song.album, "Single")}</span>
        </div>
      )}

      <div className="track-plays hidden md:block">
        <span>{(song.playCount || 0).toLocaleString()}</span>
      </div>

      <div className="track-actions">
        <button
          type="button"
          className={`like-btn ${isLiked ? "liked" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleLikeSong(song._id);
          }}
          aria-label={isLiked ? `Unlike ${song.name}` : `Like ${song.name}`}
          aria-pressed={isLiked}
        >
          <span
            className={`material-symbols-outlined ${isLiked ? "filled" : ""}`}
          >
            favorite
          </span>
        </button>

        <button
          type="button"
          className="more-btn hidden sm:flex"
          onClick={(e) => {
            e.stopPropagation();
            addToQueue(song);
            toast.success(`Added "${song.name}" to queue`);
          }}
          aria-label={`Add ${song.name} to queue`}
          title="Add to queue"
        >
          <span className="material-symbols-outlined text-[18px]">
            add_to_queue
          </span>
        </button>

        <button
          type="button"
          className="more-btn"
          onClick={(e) => {
            e.stopPropagation();
            requestPlaylistPicker(song);
          }}
          aria-label={`Add ${song.name} to playlist`}
          title="Add to playlist"
        >
          <span className="material-symbols-outlined text-[19px]">
            playlist_add
          </span>
        </button>

        {rightSlot}

        <span className="track-duration">{formatDuration(song.duration)}</span>
      </div>
    </motion.div>
  );
};

export default memo(TrackRow);
