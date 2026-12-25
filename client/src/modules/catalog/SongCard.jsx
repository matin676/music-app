import { useState, memo } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useDeleteSong } from "@/hooks/queries";
import usePlayerStore from "@/stores/usePlayerStore";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import { displayArtist } from "@/utils/displayUtils";
import { EXPRESSIVE_SPRING } from "@/utils/motion";
import ConfirmModal from "@/modules/shared/ConfirmModal";
import ProgressiveImage from "@/modules/shared/ProgressiveImage";
import ArtistLinks from "./ArtistLinks";

function SongCard({
  data,
  type = "song",
  index = 0,
  showDelete = false,
  onPlay,
}) {
  const [isDelete, setIsDelete] = useState(false);
  const play = usePlayerStore((s) => s.play);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const deleteSongMutation = useDeleteSong();
  const { isSongLiked, toggleLikeSong, requestPlaylistPicker } =
    useLibraryActions();

  const isActive = currentSong?._id === data?._id;
  const liked = isSongLiked(data?._id);

  const handlePlay = () => {
    if (onPlay) {
      onPlay(data, index);
    } else {
      play(data, [data], 0);
    }
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...EXPRESSIVE_SPRING, delay: Math.min(index, 8) * 0.02 }}
      className={`relative w-full group flex flex-col gap-2.5 cursor-pointer p-3 rounded-[24px] border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
        isActive
          ? "bg-teal-500/10 border-teal-500/40"
          : "bg-surface-card hover:bg-surface-high border-white/[0.07] hover:border-white/16"
      }`}
      onClick={type === "song" ? handlePlay : undefined}
      onKeyDown={
        type === "song"
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handlePlay();
              }
            }
          : undefined
      }
      tabIndex={type === "song" ? 0 : undefined}
      aria-label={
        type === "song"
          ? `Play ${data.name} by ${displayArtist(data)}`
          : data.name
      }
    >
      <div className="relative w-full aspect-square rounded-[18px] overflow-hidden bg-surface-low">
        <ProgressiveImage
          src={data.imageURL}
          width={400}
          alt={`${data.name} by ${displayArtist(data)} cover artwork`}
          wrapperClassName="w-full h-full"
          className="transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

        <div
          className={`absolute bottom-2.5 right-2.5 transition-all duration-200 ${
            isActive
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
        >
          <span className="w-10 h-10 rounded-full bg-teal-500 text-black flex items-center justify-center shadow-[0_6px_22px_rgba(20,184,166,0.38)]">
            <span className="material-symbols-outlined filled text-[22px]">
              {isActive && isPlaying ? "pause" : "play_arrow"}
            </span>
          </span>
        </div>

        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleLikeSong(data._id);
            }}
            aria-label={liked ? `Unlike ${data.name}` : `Like ${data.name}`}
            className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors shadow ${
              liked
                ? "bg-teal-500 text-zinc-950"
                : "bg-black/55 hover:bg-teal-500 text-white hover:text-zinc-950"
            }`}
          >
            <span
              className={`material-symbols-outlined text-[16px] ${
                liked ? "filled" : ""
              }`}
            >
              favorite
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              addToQueue(data);
              toast.success(`Added "${data.name}" to queue`);
            }}
            aria-label={`Add ${data.name} to queue`}
            className="w-8 h-8 rounded-full bg-black/55 hover:bg-teal-500 text-white hover:text-zinc-950 backdrop-blur-md flex items-center justify-center transition-colors shadow"
            title="Add to queue"
          >
            <span className="material-symbols-outlined text-[17px]">
              add_to_queue
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              requestPlaylistPicker(data);
            }}
            aria-label={`Add ${data.name} to playlist`}
            className="w-8 h-8 rounded-full bg-black/55 hover:bg-teal-500 text-white hover:text-zinc-950 backdrop-blur-md flex items-center justify-center transition-colors shadow"
            title="Add to Playlist"
          >
            <span className="material-symbols-outlined text-[17px]">
              playlist_add
            </span>
          </button>

          {showDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsDelete(true);
              }}
              aria-label={`Delete ${data.name}`}
              className="w-8 h-8 rounded-full bg-black/55 hover:bg-red-500 text-white backdrop-blur-md flex items-center justify-center transition-colors shadow"
              title="Delete Song"
            >
              <span className="material-symbols-outlined text-[16px]">
                delete
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-0.5 min-w-0 px-0.5">
        <p
          className={`text-sm font-bold truncate transition-colors ${
            isActive
              ? "text-teal-300"
              : "text-zinc-100 group-hover:text-teal-300"
          }`}
          title={data.name}
        >
          {data.name}
        </p>
        {type === "song" && (
          <div className="text-xs text-zinc-400 truncate font-medium">
            <ArtistLinks song={data} />
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={isDelete}
        onClose={() => setIsDelete(false)}
        onConfirm={() => {
          deleteSongMutation.mutate(data._id, {
            onSuccess: () => toast.success("Track deleted"),
          });
        }}
        title="Delete Song"
        message={`Delete "${data.name}" permanently?`}
        confirmLabel="Delete"
      />
    </motion.article>
  );
}

export default memo(SongCard);
