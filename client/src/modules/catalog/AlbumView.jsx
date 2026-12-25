import { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import usePlayerStore from "@/stores/usePlayerStore";
import { useAlbum } from "@/hooks/queries/useAlbumsQuery";
import { useSongs } from "@/hooks/queries";
import { useArtists } from "@/hooks/queries/useArtistsQuery";
import TrackRow from "@/modules/catalog/TrackRow";
import TrackListHeader from "@/modules/catalog/TrackListHeader";
import PageTransition from "@/modules/shared/PageTransition";
import SEO from "@/modules/shared/SEO";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { useArtworkAmbience } from "@/utils/artworkAmbience";
import { EXPRESSIVE_SPRING, TAP_SPRING } from "@/utils/motion";
import { useSongDurations } from "@/hooks/useSongDurations";
import {
  HeroSkeleton,
  SongRowSkeleton,
} from "@/modules/shared/Skeleton";

const EMPTY_LIST = [];

const AlbumView = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const play = usePlayerStore((state) => state.play);
  const addToQueue = usePlayerStore((state) => state.addToQueue);

  const decodedId = useMemo(() => {
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }, [id]);

  const { data: album, isLoading: albumLoading } = useAlbum(id);
  const fetchedAlbumName = album?.name;

  const songParams = useMemo(() => ({ limit: 200 }), []);
  const { data: allSongs = EMPTY_LIST, isLoading: songsLoading } = useSongs(songParams);

  const albumSongs = useMemo(() => {
    return allSongs.filter((song) => {
      if (!song.album) return false;
      if (typeof song.album === "object") {
        const albumId = song.album._id ? song.album._id.toString() : "";
        return (
          albumId === id ||
          song.album.name === decodedId ||
          (fetchedAlbumName && song.album.name === fetchedAlbumName)
        );
      }
      return (
        song.album === id ||
        song.album === decodedId ||
        (fetchedAlbumName && song.album === fetchedAlbumName)
      );
    });
  }, [allSongs, id, decodedId, fetchedAlbumName]);

  const albumSongsWithDuration = useSongDurations(albumSongs);
  const { data: allArtists = EMPTY_LIST } = useArtists();

  const artistIdMap = useMemo(() => {
    const map = {};
    allArtists.forEach((a) => {
      if (a.name) map[a.name.toLowerCase()] = a._id;
    });
    return map;
  }, [allArtists]);

  const loading = albumLoading || songsLoading;

  const artistName = useMemo(() => {
    if (album?.artist) {
      return typeof album.artist === "object"
        ? album.artist?.name || "Unknown Artist"
        : album.artist;
    }
    if (albumSongs.length > 0) {
      const firstSong = albumSongs[0];
      if (Array.isArray(firstSong.artists) && firstSong.artists.length > 0) {
        return firstSong.artists
          .map((a) => (typeof a === "object" ? a?.name : null))
          .filter(Boolean)
          .join(", ");
      }
      const firstArtist = firstSong.artist;
      const raw = Array.isArray(firstArtist) ? firstArtist[0] : firstArtist;
      return typeof raw === "object" && raw !== null ? raw.name : raw;
    }
    return "Unknown Artist";
  }, [album?.artist, albumSongs]);

  const artistId = artistIdMap[artistName?.toLowerCase()] || null;

  const totalDuration = useMemo(() => {
    const totalSeconds = albumSongsWithDuration.reduce(
      (sum, s) => sum + (s.duration || 0),
      0,
    );
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${mins} min ${secs} sec`;
  }, [albumSongsWithDuration]);

  const releaseYear = album?.createdAt
    ? new Date(album.createdAt).getFullYear()
    : null;

  const coverImage =
    album?.imageURL ||
    (albumSongs[0]?.album && typeof albumSongs[0].album === "object"
      ? albumSongs[0].album.imageURL
      : null) ||
    albumSongs[0]?.imageURL ||
    "/logo512.png";

  const { glowRgba } = useArtworkAmbience(coverImage);

  const albumName =
    album?.name ||
    (albumSongs[0]?.album && typeof albumSongs[0].album === "object"
      ? albumSongs[0].album.name
      : null) ||
    decodedId;

  const handlePlayAll = () => {
    if (albumSongs.length > 0) {
      play(albumSongs[0], albumSongs, 0);
    }
  };

  const handleShuffle = () => {
    if (albumSongs.length > 0) {
      const shuffled = [...albumSongs].sort(() => Math.random() - 0.5);
      play(shuffled[0], shuffled, 0);
    }
  };

  const handleQueueAlbum = () => {
    if (albumSongs.length === 0) return;
    albumSongs.forEach((song) => addToQueue(song));
    toast.success(`Added ${albumSongs.length} tracks to queue`);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Album link copied");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handlePlaySong = (song) => {
    const idx = albumSongs.findIndex((s) => s._id === song._id);
    play(song, albumSongs, idx >= 0 ? idx : 0);
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="p-6 md:p-10 space-y-8 bg-black min-h-full">
          <HeroSkeleton />
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <SongRowSkeleton key={i} />
            ))}
          </div>
        </div>
      </PageTransition>
    );
  }

  if (!albumSongs.length && !album && !songsLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-400 gap-3 bg-black">
        <span className="material-symbols-outlined text-6xl opacity-40">
          album
        </span>
        <p className="text-white font-medium">
          Album not found or has no songs
        </p>
        <button
          onClick={() => navigate(-1)}
          className="mt-2 px-5 py-2 rounded-full bg-surface-card text-teal-400 hover:bg-surface-high text-sm font-semibold transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <PageTransition>
      <SEO
        title={albumName || "Album"}
        description={`Listen to ${albumName || "this album"} by ${artistName} on Apna Player.`}
        image={coverImage}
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
        {/* AMOLED Dynamic Header */}
        <div
          style={{
            backgroundImage: `radial-gradient(circle at 12% 20%, ${glowRgba(0.22)} 0%, rgba(9,9,11, 0.96) 62%)`,
          }}
          className="flex flex-col md:flex-row items-start md:items-end gap-6 md:gap-8 p-6 md:p-8 rounded-[28px] bg-surface-low border border-white/8 shadow-2xl"
        >
          <motion.img
            src={getOptimizedImageUrl(coverImage, { width: 600 })}
            alt={`${albumName || "Album"} cover artwork`}
            className="w-44 h-44 md:w-56 md:h-56 rounded-[22px] object-cover shadow-2xl border border-white/12 shrink-0"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={EXPRESSIVE_SPRING}
          />
          <div className="flex flex-col gap-3 min-w-0 flex-1">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
              Album
            </span>
            <h1 className="font-display text-3xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight truncate">
              {albumName}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
              <button
                type="button"
                className={`font-semibold ${
                  artistId
                    ? "text-white hover:text-teal-400 hover:underline transition-colors cursor-pointer"
                    : "text-zinc-300 cursor-default"
                }`}
                onClick={() => {
                  if (artistId) navigate(`/artist/${artistId}`);
                }}
              >
                {artistName}
              </button>
              {releaseYear && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span className="font-mono tabular-nums">{releaseYear}</span>
                </>
              )}
              <span className="text-zinc-600">•</span>
              <span className="font-mono tabular-nums">{albumSongs.length} songs</span>
              <span className="text-zinc-600">•</span>
              <span className="font-mono text-zinc-400 tabular-nums">{totalDuration}</span>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <motion.button
                type="button"
                onClick={handlePlayAll}
                disabled={albumSongs.length === 0}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                transition={TAP_SPRING}
                className="h-11 px-6 rounded-full bg-teal-500 hover:bg-teal-400 text-black font-bold text-sm flex items-center gap-2 shadow-[0_6px_26px_rgba(20,184,166,0.34)] disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[22px] filled">
                  play_arrow
                </span>
                Play All
              </motion.button>

              <button
                type="button"
                onClick={handleShuffle}
                disabled={albumSongs.length < 2}
                className="h-11 px-4 rounded-full bg-surface-card hover:bg-surface-high border border-white/10 text-white text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  shuffle
                </span>
                Shuffle
              </button>

              <button
                type="button"
                onClick={handleQueueAlbum}
                disabled={albumSongs.length === 0}
                className="h-11 px-4 rounded-full bg-surface-card hover:bg-surface-high border border-white/8 text-zinc-200 text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  playlist_add
                </span>
                Add to Queue
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Copy album link"
                className="w-11 h-11 rounded-full bg-surface-card hover:bg-surface-high border border-white/8 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Copy album link"
              >
                <span className="material-symbols-outlined text-[18px]">
                  ios_share
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Tracks with Unified Header & Row Grid Contract */}
        <div className="track-list-scope mt-6">
          <TrackListHeader />
          <div className="flex flex-col mt-1">
            {albumSongsWithDuration.map((song, index) => (
              <TrackRow
                key={song._id}
                song={song}
                index={index}
                showArtist
                onPlay={() => handlePlaySong(song)}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 pt-6 border-t border-white/6 flex flex-wrap items-center gap-3 text-xs font-mono text-zinc-500">
          {releaseYear && <span>Released {releaseYear}</span>}
          {releaseYear && <span>•</span>}
          <span>
            {albumSongs
              .reduce((sum, s) => sum + (s.playCount || 0), 0)
              .toLocaleString()}{" "}
            total plays
          </span>
        </div>
      </div>
    </PageTransition>
  );
};

export default AlbumView;
