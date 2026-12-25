import { useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import usePlayerStore from "@/stores/usePlayerStore";
import useUserStore from "@/stores/useUserStore";
import useUIStore from "@/stores/useUIStore";
import { useDiscoverFeed } from "@/hooks/queries";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import { displayArtist } from "@/utils/displayUtils";
import {
  ProgressiveImage,
  GlassButton,
  GlassCard,
  PageTransition,
  SEO,
  HeroSkeleton,
  SongCardSkeleton,
  ArtistCardSkeleton,
  SongRowSkeleton,
} from "@/modules/shared";
import { SongCard, ArtistLinks } from "@/modules/catalog";
import { useArtworkAmbience } from "@/utils/artworkAmbience";
import { EXPRESSIVE_SPRING, TAP_SPRING } from "@/utils/motion";
import { MOODS, GENRES } from "@/constants/musicData";
import { getSongGenres } from "@/utils/displayUtils";
import { formatGenreLabel, formatDuration } from "@/utils/catalogValidation";
import RecentlyPlayed from "./RecentlyPlayed";
import ForYouSection from "./ForYouSection";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Morning Session";
  if (hour < 18) return "Afternoon Spin";
  return "Late Night Session";
};

const ListenPage = () => {
  const navigate = useNavigate();
  const user = useUserStore((s) => s.user);
  const play = usePlayerStore((s) => s.play);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const { isSongLiked, toggleLikeSong } = useLibraryActions();

  const { data: feed, isLoading } = useDiscoverFeed();

  const trending = useMemo(() => feed?.trending || [], [feed?.trending]);
  const newReleases = useMemo(() => feed?.newReleases || [], [feed?.newReleases]);
  const artists = useMemo(() => feed?.artists || [], [feed?.artists]);
  const albums = useMemo(() => feed?.albums || [], [feed?.albums]);
  const publicPlaylists = useMemo(
    () => feed?.publicPlaylists || [],
    [feed?.publicPlaylists],
  );
  const featuredSong = feed?.featured || trending[0] || newReleases[0] || null;
  const { glowRgba } = useArtworkAmbience(featuredSong?.imageURL);

  const quickDeckSongs = useMemo(() => trending.slice(0, 4), [trending]);

  const handleShuffleSession = () => {
    if (trending.length === 0) return;
    const shuffled = [...trending].sort(() => Math.random() - 0.5);
    play(shuffled[0], shuffled, 0);
  };

  return (
    <PageTransition>
      <SEO
        title="Listen"
        description="Stream trending tracks, explore verified artists, and launch uninterrupted audio sessions on Apna Player."
        canonicalPath="/"
      />

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-5 md:py-7 space-y-11">
        {/* Asymmetric Split Editorial Stage */}
        {isLoading && !feed ? (
          <HeroSkeleton />
        ) : (
          <section
            aria-label="Featured studio stage"
            style={{
              backgroundImage: `radial-gradient(circle at 82% 20%, ${glowRgba(0.22)} 0%, ${glowRgba(0.06)} 44%, rgba(9,9,11, 0.98) 80%)`,
            }}
            className="relative rounded-[28px] overflow-hidden border border-white/9 bg-surface-low p-5 sm:p-7 md:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
          >
            <div className="studio-grain absolute inset-0 opacity-60 pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              {/* Left Stage Narrative */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/12 border border-teal-500/25 text-teal-300 text-[11px] font-bold uppercase tracking-widest">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                    {getGreeting()}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-zinc-400">
                    {trending.length} active chart tracks · {albums.length} albums
                  </span>
                </div>

                {featuredSong ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 pt-1">
                    <button
                      type="button"
                      onClick={() => play(featuredSong, trending, 0)}
                      className="group relative w-24 h-24 sm:w-28 sm:h-28 rounded-[20px] overflow-hidden border border-white/12 bg-surface-card shrink-0 cursor-pointer shadow-lg"
                      aria-label={`Play featured track ${featuredSong.name}`}
                    >
                      <ProgressiveImage
                        src={featuredSong.imageURL}
                        width={280}
                        priority
                        alt={`${featuredSong.name} artwork`}
                        wrapperClassName="w-full h-full"
                        className="group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="w-10 h-10 rounded-full bg-teal-400 text-black flex items-center justify-center shadow-lg">
                          <span className="material-symbols-outlined filled text-xl">
                            play_arrow
                          </span>
                        </span>
                      </span>
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-[11px] font-mono uppercase tracking-widest text-teal-400 font-semibold">
                        Featured Spotlight ·{" "}
                        {user?.name?.split(" ")[0] || "Listener"}
                      </p>
                      <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-[1.08] tracking-tight truncate">
                        {featuredSong.name}
                      </h1>
                      <div className="text-sm text-zinc-300 truncate">
                        <ArtistLinks song={featuredSong} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-mono tabular-nums text-zinc-400">
                        <span>
                          {(featuredSong.playCount || 0).toLocaleString()} plays
                        </span>
                        {featuredSong.duration > 0 && (
                          <>
                            <span className="text-zinc-600">·</span>
                            <span>{formatDuration(featuredSong.duration)}</span>
                          </>
                        )}
                        {getSongGenres(featuredSong)
                          .slice(0, 2)
                          .map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() =>
                                navigate(`/browse?genre=${encodeURIComponent(g)}`)
                              }
                              className="px-2.5 py-0.5 rounded-full bg-white/6 hover:bg-teal-500/20 border border-white/8 text-[11px] font-sans font-semibold text-zinc-200 hover:text-teal-300 transition-colors cursor-pointer"
                            >
                              {formatGenreLabel(g)}
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.06] tracking-tight">
                      Studio Listening,{" "}
                      <span className="text-teal-400">
                        {user?.name?.split(" ")[0] || "Ready"}
                      </span>
                    </h1>
                    <p className="text-zinc-400 text-sm sm:text-base max-w-xl leading-relaxed">
                      Uninterrupted studio playback with instant queue control,
                      multi-artist catalogs, and personalized rotation.
                    </p>
                  </>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {featuredSong && (
                    <GlassButton
                      variant="primary"
                      onClick={() => play(featuredSong, trending, 0)}
                    >
                      <span className="material-symbols-outlined filled text-[20px]">
                        play_arrow
                      </span>
                      Play Top Chart
                    </GlassButton>
                  )}

                  {trending.length > 1 && (
                    <GlassButton
                      variant="secondary"
                      onClick={handleShuffleSession}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        shuffle
                      </span>
                      Shuffle Mix
                    </GlassButton>
                  )}

                  <GlassButton
                    variant="ghost"
                    onClick={() => setCommandPaletteOpen(true)}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      search
                    </span>
                    Quick Jump (⌘K)
                  </GlassButton>
                </div>

                {/* Genre & Mood Filter Rail */}
                <div className="flex items-center gap-2 pt-2 overflow-x-auto scrollbar-hide">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 shrink-0 mr-1">
                    Vibe:
                  </span>
                  {MOODS.slice(0, 5).map((mood) => (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      transition={TAP_SPRING}
                      key={mood.id}
                      type="button"
                      onClick={() => navigate(`/browse?mood=${mood.id}`)}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-card hover:bg-teal-500/15 border border-white/8 hover:border-teal-500/40 text-xs font-semibold text-zinc-300 hover:text-teal-300 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px] text-teal-400">
                        {mood.icon}
                      </span>
                      {mood.name}
                    </motion.button>
                  ))}
                  {GENRES.slice(0, 4).map((genre) => (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      transition={TAP_SPRING}
                      key={genre.id}
                      type="button"
                      onClick={() => navigate(`/browse?genre=${genre.id}`)}
                      className="shrink-0 inline-flex items-center px-3 py-1.5 rounded-full bg-white/4 hover:bg-white/10 border border-white/8 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      {genre.name}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Right Quick-Play Numbered Stage Deck */}
              {quickDeckSongs.length > 0 && (
                <div className="lg:col-span-5 rounded-[22px] bg-black/80 border border-white/8 p-3.5 space-y-1.5 backdrop-blur-xl">
                  <div className="flex items-center justify-between px-2 pb-1.5 border-b border-white/6">
                    <span className="text-[10.5px] font-bold uppercase tracking-widest text-teal-400">
                      Instant Stage Deck
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate("/browse")}
                      className="text-[11px] font-semibold text-zinc-400 hover:text-white transition-colors"
                    >
                      Explore All →
                    </button>
                  </div>

                  {quickDeckSongs.map((song, idx) => {
                    const active = currentSong?._id === song._id;
                    return (
                      <div
                        key={song._id}
                        className={`group flex items-center gap-3 p-2 rounded-xl transition-colors ${
                          active
                            ? "bg-teal-500/12 border border-teal-500/25"
                            : "hover:bg-white/5 border border-transparent"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => play(song, trending, idx)}
                          className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <span className="w-5 text-xs font-mono font-bold text-zinc-500 group-hover:text-teal-400 text-center shrink-0">
                            {active && isPlaying ? (
                              <span className="material-symbols-outlined text-base text-teal-400">
                                graphic_eq
                              </span>
                            ) : (
                              `0${idx + 1}`
                            )}
                          </span>
                          <ProgressiveImage
                            src={song.imageURL}
                            width={120}
                            priority={idx === 0}
                            alt={`${song.name} cover`}
                            wrapperClassName="w-10 h-10 rounded-lg shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-semibold truncate ${
                                active ? "text-teal-300" : "text-white"
                              }`}
                            >
                              {song.name}
                            </p>
                            <p className="text-xs text-zinc-400 truncate">
                              {displayArtist(song)}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            addToQueue(song);
                            toast.success(`Added "${song.name}" to queue`);
                          }}
                          aria-label={`Add ${song.name} to queue`}
                          className="w-7 h-7 rounded-lg text-zinc-500 hover:text-white hover:bg-white/10 opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center transition-all shrink-0"
                          title="Queue next"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            add_to_queue
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Secondary Progressive Sections (Never block Hero) */}
        <RecentlyPlayed />
        <ForYouSection />

        {/* Trending Listening Chart (2-Column Compact Deck) */}
        <section aria-labelledby="trending-chart-heading">
          <div className="flex items-end justify-between mb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-teal-400">
                Most Streamed
              </p>
              <h2
                id="trending-chart-heading"
                className="font-display text-2xl md:text-3xl font-extrabold text-white mt-0.5"
              >
                Studio Charts
              </h2>
            </div>
            <GlassButton
              variant="ghost"
              size="sm"
              onClick={() => navigate("/browse")}
            >
              Full Catalog
              <span className="material-symbols-outlined text-base">
                arrow_forward
              </span>
            </GlassButton>
          </div>

          {isLoading && !feed ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[...Array(6)].map((_, i) => (
                <SongRowSkeleton key={i} />
              ))}
            </div>
          ) : trending.length === 0 ? (
            <div className="rounded-[24px] bg-surface-low border border-white/8 p-10 text-center text-zinc-400">
              No public tracks published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
              {trending.slice(0, 8).map((song, idx) => {
                const active = currentSong?._id === song._id;
                const liked = isSongLiked(song._id);
                return (
                  <motion.div
                    key={song._id}
                    whileHover={{ x: 3 }}
                    transition={EXPRESSIVE_SPRING}
                    className={`group flex items-center gap-3 p-2.5 rounded-2xl border transition-colors cursor-pointer ${
                      active
                        ? "bg-teal-500/10 border-teal-500/35"
                        : "bg-surface-low hover:bg-surface-card border-white/[0.07] hover:border-white/[0.14]"
                    }`}
                    onClick={() => play(song, trending, idx)}
                  >
                    <span className="w-7 text-xs font-mono font-bold text-zinc-500 text-center shrink-0">
                      {active && isPlaying ? (
                        <span className="material-symbols-outlined text-lg text-teal-400">
                          equalizer
                        </span>
                      ) : (
                        String(idx + 1).padStart(2, "0")
                      )}
                    </span>

                    <ProgressiveImage
                      src={song.imageURL}
                      width={140}
                      alt={`${song.name} cover`}
                      wrapperClassName="w-12 h-12 rounded-xl shrink-0"
                    />

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-bold truncate ${
                          active ? "text-teal-300" : "text-white"
                        }`}
                      >
                        {song.name}
                      </p>
                      <div className="text-xs text-zinc-400 truncate mt-0.5">
                        <ArtistLinks song={song} />
                      </div>
                    </div>

                    <span className="hidden sm:inline text-[11px] font-mono text-zinc-500 tabular-nums px-2 shrink-0 whitespace-nowrap">
                      {(song.playCount || 0).toLocaleString()}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLikeSong(song._id);
                        }}
                        aria-label={liked ? `Unlike ${song.name}` : `Like ${song.name}`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          liked
                            ? "text-teal-400"
                            : "text-zinc-500 hover:text-white"
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[18px] ${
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
                          addToQueue(song);
                          toast.success(`Added "${song.name}" to queue`);
                        }}
                        aria-label={`Add ${song.name} to queue`}
                        className="w-8 h-8 rounded-full text-zinc-500 hover:text-white hover:bg-white/8 flex items-center justify-center transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          add_to_queue
                        </span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* Fresh Drops (Horizontal Snap Carousel) */}
        {newReleases.length > 0 && (
          <section aria-labelledby="fresh-drops-heading">
            <div className="flex items-end justify-between mb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                  Latest Additions
                </p>
                <h2
                  id="fresh-drops-heading"
                  className="font-display text-2xl md:text-3xl font-bold text-white mt-0.5"
                >
                  Fresh Drops
                </h2>
              </div>
              <GlassButton
                variant="ghost"
                size="sm"
                onClick={() => navigate("/browse")}
              >
                Explore All
                <span className="material-symbols-outlined text-base">
                  arrow_forward
                </span>
              </GlassButton>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide snap-x snap-mandatory">
              {newReleases.slice(0, 10).map((song, i) => (
                <div key={song._id} className="w-42 sm:w-46 md:w-48 shrink-0 snap-start">
                  <SongCard
                    data={song}
                    index={i}
                    onPlay={() => play(song, newReleases, i)}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Featured Artists (Snap Carousel) */}
        <section aria-labelledby="artists-heading">
          <div className="flex justify-between items-end mb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                Verified &amp; Rising
              </p>
              <h2
                id="artists-heading"
                className="font-display text-2xl md:text-3xl font-bold text-white mt-0.5"
              >
                Featured Artists
              </h2>
            </div>
          </div>

          <div className="flex gap-5 overflow-x-auto pb-3 scrollbar-hide snap-x snap-mandatory">
            {isLoading && !feed
              ? [...Array(6)].map((_, i) => <ArtistCardSkeleton key={i} />)
              : artists.slice(0, 12).map((artist) => (
                  <button
                    key={artist._id}
                    type="button"
                    className="shrink-0 snap-start flex flex-col items-center gap-2.5 w-32 group cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-2xl p-1.5"
                    onClick={() => navigate(`/artist/${artist._id}`)}
                    aria-label={`View artist ${artist.name}`}
                  >
                    <ProgressiveImage
                      src={artist.imageURL}
                      width={260}
                      fallbackIcon="person"
                      alt={`${artist.name} portrait`}
                      wrapperClassName="w-28 h-28 rounded-full border-2 border-white/10 group-hover:border-teal-400 transition-colors shadow-lg"
                      className="group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="flex items-center justify-center gap-1 w-full px-1">
                      <span className="text-sm font-semibold truncate text-zinc-100 group-hover:text-teal-300 transition-colors">
                        {artist.name}
                      </span>
                      {artist.verified && (
                        <span
                          className="material-symbols-outlined filled text-teal-400 shrink-0 text-[15px]"
                          title="Verified Artist"
                        >
                          verified
                        </span>
                      )}
                    </div>
                  </button>
                ))}
          </div>
        </section>

        {/* Albums (Horizontal Snap Rail) */}
        <section aria-labelledby="albums-heading">
          <div className="flex justify-between items-end mb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                Full Projects
              </p>
              <h2
                id="albums-heading"
                className="font-display text-2xl md:text-3xl font-bold text-white mt-0.5"
              >
                New Albums
              </h2>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide snap-x snap-mandatory">
            {isLoading && !feed
              ? [...Array(6)].map((_, i) => (
                  <div key={i} className="w-42 sm:w-46 md:w-48 shrink-0">
                    <SongCardSkeleton />
                  </div>
                ))
              : albums.slice(0, 10).map((album) => (
                  <div key={album._id} className="w-42 sm:w-46 md:w-48 shrink-0 snap-start">
                    <GlassCard
                      image={album.imageURL}
                      title={album.name}
                      subtitle={
                        typeof album.artist === "object"
                          ? album.artist?.name
                          : album.artist || "Album"
                      }
                      onClick={() => navigate(`/album/${album._id}`)}
                      className="group"
                    />
                  </div>
                ))}
          </div>
        </section>

        {/* Community Public Playlists */}
        {publicPlaylists.length > 0 && (
          <section aria-labelledby="playlists-heading">
            <div className="flex justify-between items-end mb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                  Community Collections
                </p>
                <h2
                  id="playlists-heading"
                  className="font-display text-2xl md:text-3xl font-bold text-white mt-0.5"
                >
                  Public Playlists
                </h2>
              </div>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide snap-x snap-mandatory">
              {publicPlaylists.slice(0, 10).map((pl) => (
                <div key={pl._id} className="w-42 sm:w-46 md:w-48 shrink-0 snap-start">
                  <GlassCard
                    image={pl.imageURL || "/logo512.png"}
                    title={pl.name}
                    subtitle={`${pl.songs?.length || 0} tracks`}
                    onClick={() => navigate(`/playlist/${pl._id}`)}
                    className="group"
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
};

export default ListenPage;
