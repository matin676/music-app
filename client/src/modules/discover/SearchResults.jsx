import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useSongs, useArtists } from "@/hooks/queries";
import usePlayerStore from "@/stores/usePlayerStore";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { displayArtist, getSongArtists } from "@/utils/displayUtils";
import { SongCard, ArtistLinks } from "@/modules/catalog";
import { SongCardSkeleton } from "@/modules/shared/Skeleton";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const SearchResults = ({ query }) => {
  const navigate = useNavigate();
  const play = usePlayerStore((s) => s.play);

  const params = useMemo(
    () => (query ? { search: query, limit: 30 } : {}),
    [query],
  );

  const { data: songs = [], isLoading, isError } = useSongs(params, {
    enabled: !!query,
  });

  const { data: allArtists = [] } = useArtists();

  const artistIdMap = useMemo(() => {
    const map = {};
    allArtists.forEach((a) => {
      if (a.name) map[a.name.toLowerCase()] = a._id;
    });
    return map;
  }, [allArtists]);

  const artists = useMemo(() => {
    const map = new Map();
    songs.forEach((s) => {
      getSongArtists(s).forEach((entry) => {
        const key = entry.name.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            name: entry.name,
            _id: entry._id || artistIdMap[key] || null,
            imageURL: null,
            verified: Boolean(entry.verified),
          });
        }
      });
    });
    allArtists.forEach((a) => {
      const key = a.name?.toLowerCase();
      if (key && map.has(key)) {
        if (a.imageURL) map.get(key).imageURL = a.imageURL;
        map.get(key).verified = Boolean(a.verified);
        if (!map.get(key)._id) map.get(key)._id = a._id;
      }
    });
    return Array.from(map.values()).slice(0, 6);
  }, [songs, artistIdMap, allArtists]);

  const albums = useMemo(() => {
    const map = new Map();
    songs.forEach((s) => {
      if (s.album && typeof s.album === "object" && s.album.name) {
        const key = s.album._id || s.album.name;
        if (!map.has(key)) {
          map.set(key, {
            _id: s.album._id || null,
            name: s.album.name,
            imageURL: s.album.imageURL || s.imageURL,
          });
        }
      }
    });
    return Array.from(map.values()).slice(0, 6);
  }, [songs]);

  const handlePlayAll = () => {
    if (songs.length > 0) play(songs[0], songs, 0);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-10 pb-12">
        <div className="h-32 rounded-[26px] bg-surface-low border border-white/6 animate-pulse max-w-2xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <SongCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <span className="material-symbols-outlined text-5xl text-red-400/60 mb-4">
          error
        </span>
        <h3 className="text-lg font-bold text-white mb-2">Search failed</h3>
        <p className="text-zinc-400 text-sm">
          Something went wrong. Please try again.
        </p>
      </div>
    );
  }

  if (!songs.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center text-zinc-400">
        <span className="material-symbols-outlined text-6xl mb-4 opacity-50">
          search_off
        </span>
        <h3 className="text-xl font-bold text-white mb-2">
          No results for &ldquo;{query}&rdquo;
        </h3>
        <p className="text-sm max-w-sm">
          Try different keywords or explore genres and moods below.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      className="flex flex-col gap-10 pb-12"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-400 font-medium">
            {songs.length} result{songs.length !== 1 ? "s" : ""} for
          </p>
          <h2 className="font-display text-2xl font-bold text-white">
            &ldquo;{query}&rdquo;
          </h2>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handlePlayAll}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-teal-500 hover:bg-teal-400 text-black font-bold text-sm transition-colors shadow-[0_6px_24px_rgba(20,184,166,0.3)] cursor-pointer"
        >
          <span className="material-symbols-outlined filled text-lg">
            play_arrow
          </span>
          <span className="hidden sm:inline">Play All</span>
        </motion.button>
      </div>

      {songs[0] && (
        <section>
          <h2 className="text-white text-xl font-bold mb-4">Top Result</h2>
          <motion.div
            className="flex items-center gap-5 p-5 bg-surface-low hover:bg-surface-card border border-white/9 hover:border-teal-500/35 rounded-[26px] transition-colors cursor-pointer group max-w-2xl"
            variants={itemVariants}
            whileHover={{ y: -2 }}
            onClick={() => play(songs[0], songs, 0)}
          >
            <img
              src={getOptimizedImageUrl(songs[0].imageURL, { width: 260 })}
              alt={`${songs[0].name} by ${displayArtist(songs[0])} cover`}
              className="w-20 h-20 md:w-28 md:h-28 rounded-[18px] object-cover shadow-lg shrink-0"
            />
            <div className="flex flex-col gap-1.5 min-w-0 flex-1">
              <h3 className="text-xl md:text-2xl font-bold text-white truncate group-hover:text-teal-400 transition-colors">
                {songs[0].name}
              </h3>
              <p className="text-zinc-300 font-medium flex items-center gap-2 text-sm flex-wrap">
                <span className="text-[10px] bg-surface-card border border-white/10 px-2.5 py-0.5 rounded-full text-zinc-200 uppercase tracking-wider font-bold">
                  Song
                </span>
                <span className="text-zinc-600">•</span>
                <ArtistLinks song={songs[0]} />
                {songs[0].album?.name && (
                  <>
                    <span className="text-zinc-600">•</span>
                    <span className="truncate text-zinc-400">
                      {songs[0].album.name}
                    </span>
                  </>
                )}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-teal-500 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all shrink-0">
              <span className="material-symbols-outlined filled text-black text-2xl ml-0.5">
                play_arrow
              </span>
            </div>
          </motion.div>
        </section>
      )}

      {songs.length > 1 && (
        <section>
          <h2 className="text-white text-xl font-bold mb-4">Songs</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {songs.map((song, index) => (
              <motion.div key={song._id} variants={itemVariants}>
                <SongCard
                  data={song}
                  index={index}
                  type="song"
                  onPlay={() => play(song, songs, index)}
                />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {artists.length > 0 && (
        <section>
          <h2 className="text-white text-xl font-bold mb-4">Artists</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {artists.map((artist) => (
              <motion.div
                key={artist.name}
                className="flex flex-col items-center gap-3 p-3.5 rounded-[24px] hover:bg-surface-card border border-transparent hover:border-white/8 transition-colors cursor-pointer group"
                variants={itemVariants}
                whileHover={{ y: -3 }}
                onClick={() => {
                  if (artist._id) navigate(`/artist/${artist._id}`);
                }}
              >
                <div className="w-20 h-20 md:w-28 md:h-28 rounded-full bg-surface-low flex items-center justify-center shadow-lg overflow-hidden border border-white/10">
                  {artist.imageURL ? (
                    <img
                      src={getOptimizedImageUrl(artist.imageURL, { width: 240 })}
                      alt={`${artist.name} portrait`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-4xl text-zinc-600">
                      person
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-1 w-full">
                  <span className="text-white text-sm font-bold truncate group-hover:text-teal-400 transition-colors">
                    {artist.name}
                  </span>
                  {artist.verified && (
                    <span className="material-symbols-outlined filled text-teal-400 shrink-0 text-[15px]">
                      verified
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {albums.length > 0 && (
        <section>
          <h2 className="text-white text-xl font-bold mb-4">Albums</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {albums.map((album) => (
              <motion.div
                key={album._id || album.name}
                className="flex flex-col gap-3 p-3 rounded-[24px] bg-surface-low hover:bg-surface-card border border-white/6 hover:border-white/[0.14] transition-colors cursor-pointer group"
                variants={itemVariants}
                whileHover={{ y: -3 }}
                onClick={() =>
                  navigate(
                    `/album/${album._id || encodeURIComponent(album.name)}`,
                  )
                }
              >
                <div className="w-full aspect-square rounded-[18px] overflow-hidden bg-surface-card flex items-center justify-center shadow-lg border border-white/6">
                  {album.imageURL ? (
                    <img
                      src={getOptimizedImageUrl(album.imageURL, { width: 320 })}
                      alt={`${album.name} album cover`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-3xl text-zinc-600">
                      album
                    </span>
                  )}
                </div>
                <span className="text-white text-sm font-medium truncate group-hover:text-teal-400 transition-colors">
                  {album.name}
                </span>
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};

export default SearchResults;
