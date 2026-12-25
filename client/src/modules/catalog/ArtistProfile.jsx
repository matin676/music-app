import { useState, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
} from "framer-motion";
import usePlayerStore from "@/stores/usePlayerStore";
import { useArtist } from "@/hooks/queries/useArtistsQuery";
import { useSongs } from "@/hooks/queries";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import TrackRow from "@/modules/catalog/TrackRow";
import TrackListHeader from "@/modules/catalog/TrackListHeader";
import PageTransition from "@/modules/shared/PageTransition";
import SEO from "@/modules/shared/SEO";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { useArtworkAmbience } from "@/utils/artworkAmbience";
import { PILL_SPRING, TAP_SPRING } from "@/utils/motion";
import {
  HeroSkeleton,
  SongRowSkeleton,
} from "@/modules/shared/Skeleton";
import { useSongDurations } from "@/hooks/useSongDurations";

const EMPTY_LIST = [];

const ArtistProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const play = usePlayerStore((state) => state.play);
  const { isArtistFollowed, toggleFollowArtist } = useLibraryActions();

  const containerRef = useRef(null);
  const { scrollY } = useScroll({ container: containerRef });

  const [activeTab, setActiveTab] = useState("overview");

  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0]);
  const heroScale = useTransform(scrollY, [0, 300], [1, 1.08]);

  const { data: artist, isLoading: artistLoading } = useArtist(id);
  const { glowRgba } = useArtworkAmbience(artist?.imageURL);

  const songParams = useMemo(
    () => (id ? { artistId: id, limit: 50, sort: "popularity" } : { limit: 0 }),
    [id],
  );
  const { data: artistSongs = EMPTY_LIST, isLoading: songsLoading } = useSongs(
    songParams,
    { enabled: !!id },
  );

  const loading = artistLoading || songsLoading;
  const songsWithDuration = useSongDurations(artistSongs);

  const handlePlayAll = () => {
    if (artistSongs.length > 0) {
      play(artistSongs[0], artistSongs, 0);
    }
  };

  const handleShuffle = () => {
    if (artistSongs.length > 0) {
      const shuffled = [...artistSongs].sort(() => Math.random() - 0.5);
      play(shuffled[0], shuffled, 0);
    }
  };

  const handlePlaySong = (song) => {
    const idx = artistSongs.findIndex((s) => s._id === song._id);
    play(song, artistSongs, idx >= 0 ? idx : 0);
  };

  const isFollowing = isArtistFollowed(id);

  const albums = useMemo(() => {
    const map = new Map();
    artistSongs.forEach((s) => {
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
    return Array.from(map.values());
  }, [artistSongs]);

  const computedSongPlays = artistSongs.reduce(
    (sum, s) => sum + (s.playCount || 0),
    0,
  );
  const totalPlays = artist?.totalPlays ?? computedSongPlays;
  const monthlyListeners = (artist?.monthlyListeners ?? 0).toLocaleString();
  const followers = (artist?.followersCount ?? 0).toLocaleString();

  if (loading) {
    return (
      <PageTransition>
        <div className="h-full w-full bg-black p-6 md:p-10 space-y-8">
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

  if (!artist && !loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-400 gap-4 bg-black">
        <span className="material-symbols-outlined text-6xl opacity-40">
          person_off
        </span>
        <p className="font-medium text-white">Artist not found.</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2 rounded-full bg-surface-card text-teal-400 hover:bg-surface-high text-sm font-semibold transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "tracks", label: "Top Songs" },
    { id: "albums", label: "Discography" },
    { id: "about", label: "About" },
  ];

  return (
    <PageTransition>
      <SEO
        title={artist?.name || "Artist"}
        description={
          artist?.description ||
          `Listen to ${artist?.name || "this artist"}'s top songs and discography on Apna Player.`
        }
        image={artist?.imageURL}
      />
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-auto overflow-x-hidden bg-black relative scroll-smooth"
      >
        {/* Hero Section */}
        <div className="relative h-[42vh] min-h-[340px] w-full overflow-hidden">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="absolute top-5 left-5 sm:left-8 z-20 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-black/65 hover:bg-surface-card border border-white/15 backdrop-blur-md text-xs font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">
              arrow_back
            </span>
            Back
          </button>
          <motion.div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${getOptimizedImageUrl(artist?.imageURL, { width: 1200 }) || "/logo512.png"})`,
              scale: heroScale,
              opacity: heroOpacity,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${glowRgba(0.18)} 0%, rgba(0,0,0,0.68) 55%, #000000 100%)`,
            }}
          />

          <div className="absolute bottom-0 left-0 w-full p-6 md:p-10 flex flex-col md:flex-row items-start md:items-end gap-6 md:gap-8 z-10">
            <div className="relative shrink-0 hidden md:block">
              <div className="w-44 h-44 lg:w-52 lg:h-52 rounded-full shadow-2xl ring-2 ring-white/15 overflow-hidden bg-surface-low">
                <img
                  src={getOptimizedImageUrl(artist?.imageURL, { width: 500 }) || "/logo512.png"}
                  alt={`${artist?.name} profile photo`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 flex-1 min-w-0">
              {artist?.verified && (
                <div className="flex items-center gap-1.5 text-teal-400 font-bold text-xs tracking-widest uppercase">
                  <span className="material-symbols-outlined filled text-[16px]">
                    verified
                  </span>
                  Verified Artist
                </div>
              )}
              <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-none truncate">
                {artist?.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300 font-mono tabular-nums">
                <span>{monthlyListeners} monthly listeners</span>
                <span className="w-1 h-1 bg-zinc-600 rounded-full" />
                <span>{followers} followers</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-2">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  transition={TAP_SPRING}
                  onClick={handlePlayAll}
                  disabled={artistSongs.length === 0}
                  className="h-11 px-6 rounded-full bg-teal-500 hover:bg-teal-400 text-black font-bold text-sm flex items-center gap-2 shadow-[0_6px_26px_rgba(20,184,166,0.34)] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span className="material-symbols-outlined filled text-[22px]">
                    play_arrow
                  </span>
                  Play
                </motion.button>

                <button
                  type="button"
                  onClick={handleShuffle}
                  disabled={artistSongs.length < 2}
                  className="h-11 px-5 rounded-full bg-surface-card hover:bg-surface-high border border-white/10 text-white font-semibold text-sm flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    shuffle
                  </span>
                  Shuffle
                </button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  transition={TAP_SPRING}
                  onClick={() => toggleFollowArtist(id, artist?.name)}
                  aria-pressed={isFollowing}
                  className={`h-11 px-6 rounded-full border font-bold text-sm transition-colors cursor-pointer ${
                    isFollowing
                      ? "border-teal-500/60 text-teal-300 bg-teal-500/15"
                      : "border-white/20 text-white hover:border-white/50 bg-surface-low"
                  }`}
                >
                  {isFollowing ? "Following" : "Follow"}
                </motion.button>
              </div>
            </div>
          </div>
        </div>

        {/* Expressive Navigation Pills */}
        <div className="sticky top-0 z-20 bg-black/92 backdrop-blur-2xl border-b border-white/8 px-6 md:px-10 py-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-low border border-white/8 overflow-x-auto no-scrollbar max-w-full">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold tracking-wide transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? "text-black"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabArtist"
                    className="absolute inset-0 rounded-full bg-teal-500"
                    transition={PILL_SPRING}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6 md:p-10 max-w-7xl mx-auto min-h-[50vh]">
          <AnimatePresence mode="wait">
            {activeTab === "overview" && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="flex flex-col gap-12"
              >
                <section>
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="font-display text-xl font-bold text-white">
                      Popular Tracks
                    </h2>
                    {songsWithDuration.length > 5 && (
                      <button
                        onClick={() => setActiveTab("tracks")}
                        className="text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
                      >
                        See All ({songsWithDuration.length})
                      </button>
                    )}
                  </div>
                  <div className="flex flex-col track-list-scope track-list-scope--with-album">
                    {songsWithDuration.slice(0, 5).map((song, i) => (
                      <TrackRow
                        key={song._id}
                        song={song}
                        index={i}
                        showAlbum
                        onPlay={() => handlePlaySong(song)}
                      />
                    ))}
                    {songsWithDuration.length === 0 && (
                      <p className="text-zinc-500 text-sm py-8 text-center">
                        No songs found for this artist.
                      </p>
                    )}
                  </div>
                </section>

                {albums.length > 0 && (
                  <section>
                    <div className="flex items-center justify-between mb-5">
                      <h2 className="font-display text-xl font-bold text-white">
                        Discography
                      </h2>
                      <button
                        onClick={() => setActiveTab("albums")}
                        className="text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
                      >
                        Show All
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
                      {albums.slice(0, 6).map((album) => (
                        <div
                          key={album._id || album.name}
                          onClick={() =>
                            navigate(
                              `/album/${album._id || encodeURIComponent(album.name)}`,
                            )
                          }
                          className="group relative aspect-square rounded-[22px] overflow-hidden bg-surface-card border border-white/8 hover:border-teal-500/35 cursor-pointer transition-colors"
                        >
                          <img
                            src={getOptimizedImageUrl(album.imageURL, { width: 400 }) || "/logo512.png"}
                            alt={`${album.name} album cover`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent" />
                          <div className="absolute bottom-0 left-0 w-full p-3.5">
                            <p className="font-bold text-sm text-white truncate">
                              {album.name}
                            </p>
                            <p className="text-xs text-zinc-400">Album</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </motion.div>
            )}

            {activeTab === "tracks" && (
              <motion.div
                key="tracks"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
              >
                <h2 className="font-display text-xl font-bold text-white mb-5">
                  All Songs
                </h2>
                <div className="flex flex-col track-list-scope track-list-scope--with-album">
                  <TrackListHeader showAlbum className="mb-1" />
                  {songsWithDuration.map((song, i) => (
                    <TrackRow
                      key={song._id}
                      song={song}
                      index={i}
                      showAlbum
                      onPlay={() => handlePlaySong(song)}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === "albums" && (
              <motion.div
                key="albums"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
              >
                <h2 className="font-display text-xl font-bold text-white mb-5">
                  Albums & Singles
                </h2>
                {albums.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
                    {albums.map((album) => (
                      <div
                        key={album._id || album.name}
                        onClick={() =>
                          navigate(
                            `/album/${album._id || encodeURIComponent(album.name)}`,
                          )
                        }
                        className="group cursor-pointer p-3.5 rounded-[24px] bg-surface-card hover:bg-surface-high border border-white/8 hover:border-white/16 transition-colors"
                      >
                        <div className="relative aspect-square rounded-lg overflow-hidden mb-3 shadow-lg">
                          <img
                            src={getOptimizedImageUrl(album.imageURL, { width: 400 }) || "/logo512.png"}
                            alt={`${album.name} album cover`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        </div>
                        <h3 className="text-white text-sm font-bold truncate group-hover:text-teal-400 transition-colors">
                          {album.name}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-1">Album</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-zinc-500 text-sm py-8 text-center">
                    No albums found.
                  </p>
                )}
              </motion.div>
            )}

            {activeTab === "about" && (
              <motion.div
                key="about"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-8"
              >
                <div className="lg:col-span-2 bg-surface-low border border-white/8 rounded-[24px] p-6">
                  <h2 className="font-display text-xl font-bold text-white mb-4">
                    Biography
                  </h2>
                  <p className="text-zinc-300 leading-relaxed text-base whitespace-pre-line">
                    {artist?.description?.trim() ||
                      "No biography added for this artist yet."}
                  </p>
                </div>
                <div className="flex flex-col gap-6">
                  <div className="bg-surface-low border border-white/8 rounded-[24px] p-6">
                    <h3 className="font-display text-base font-bold text-white mb-4">
                      Stats
                    </h3>
                    <div className="flex flex-col gap-3 text-sm">
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Monthly Listeners</span>
                        <span className="font-mono font-bold text-white">
                          {monthlyListeners}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Followers</span>
                        <span className="font-mono font-bold text-white">
                          {followers}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Total Songs</span>
                        <span className="font-mono font-bold text-white">
                          {artistSongs.length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Albums</span>
                        <span className="font-mono font-bold text-white">
                          {albums.length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Play Count</span>
                        <span className="font-mono font-bold text-teal-400">
                          {totalPlays.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-surface-low border border-white/8 rounded-[24px] p-6">
                    <h3 className="font-display text-base font-bold text-white mb-4">
                      Socials
                    </h3>
                    <div className="flex flex-col gap-2.5">
                      {artist?.instagram && (
                        <a
                          href={
                            artist.instagram.startsWith("http")
                              ? artist.instagram
                              : `https://instagram.com/${artist.instagram}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-3 rounded-xl bg-white/4 hover:bg-white/8 transition-colors text-sm font-medium text-zinc-200"
                        >
                          <span>Instagram</span>
                          <span className="material-symbols-outlined text-[16px]">
                            open_in_new
                          </span>
                        </a>
                      )}
                      {artist?.twitter && (
                        <a
                          href={
                            artist.twitter.startsWith("http")
                              ? artist.twitter
                              : `https://twitter.com/${artist.twitter}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-3 rounded-xl bg-white/4 hover:bg-white/8 transition-colors text-sm font-medium text-zinc-200"
                        >
                          <span>Twitter / X</span>
                          <span className="material-symbols-outlined text-[16px]">
                            open_in_new
                          </span>
                        </a>
                      )}
                      {!artist?.instagram && !artist?.twitter && (
                        <p className="text-zinc-500 text-sm py-2 text-center">
                          No social links available.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </PageTransition>
  );
};

export default ArtistProfile;
