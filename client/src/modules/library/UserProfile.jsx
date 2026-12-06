import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useSongs, usePlaylists, useAlbums, useArtists } from "@/hooks/queries";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import GlassButton from "@/modules/shared/GlassButton";
import GlassCard from "@/modules/shared/GlassCard";
import useUserStore from "@/stores/useUserStore";
import usePlayerStore from "@/stores/usePlayerStore";
import PageTransition from "@/modules/shared/PageTransition";
import SEO from "@/modules/shared/SEO";
import { getOptimizedImageUrl } from "@/utils/cloudinary";
import { displayArtist } from "@/utils/displayUtils";

const PROFILE_TABS = [
  { id: "playlists", label: "Playlists" },
  { id: "albums", label: "Albums" },
  { id: "artists", label: "Artists" },
  { id: "liked", label: "Liked Songs" },
];

const UserProfile = () => {
  const { user } = useUserStore();
  const { toggleLikeSong } = useLibraryActions();
  const { data: allSongs = [] } = useSongs();
  const play = usePlayerStore((state) => state.play);
  const navigate = useNavigate();
  const { data: albumsData } = useAlbums();
  const { data: artistsData } = useArtists();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "playlists";
  const [activeTab, setActiveTab] = useState(initialTab);
  const { data: playlistsData } = usePlaylists();
  const playlists = playlistsData || [];

  // Sync state with URL param
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && PROFILE_TABS.some((t) => t.id === tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Update URL when tab changes
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  // Derive user playlists
  const userPlaylists =
    playlists?.filter((item) => {
      const ownerId =
        typeof item.user === "object" ? item.user?._id : item.user;
      return String(ownerId) === String(user?._id);
    }) || [];

  const favourites = user?.likedSongs || [];

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Profile link copied");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const addSongToContext = (index, favoriteSongs) => {
    play(favoriteSongs[index], favoriteSongs, index);
  };

  // Derived favorite songs
  const favoriteSongs = favourites
    .map((id) => allSongs?.find((song) => song._id === id))
    .filter(Boolean);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
  };

  // Helper to get user image safely
  const userImage =
    user?.imageURL ||
    user?.photoURL ||
    "/logo192.png";
  const userName = user?.name || user?.displayName || "User";
  const userHandle = userName.toLowerCase().replace(/\s+/g, "");

  return (
    <PageTransition>
      <SEO
        title="Your Library"
        description="Manage your playlists, albums, followed artists, and liked songs on Apna Player."
      />
      <div className="flex flex-col h-full w-full overflow-hidden bg-[#09090d]">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#09090d]">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-6 md:py-10 flex flex-col gap-8">
            {/* Profile Header Card */}
            <div className="relative rounded-3xl border border-white/[0.08] bg-[#13131b] p-6 md:p-8 overflow-hidden shadow-2xl">
              <div className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-amber-500/10 blur-[100px] pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row gap-6 md:gap-8 items-start md:items-end w-full">
                {/* Avatar */}
                <div className="relative group shrink-0">
                  <div
                    className="bg-center bg-no-repeat bg-cover rounded-full size-28 sm:size-36 md:size-44 shadow-2xl shadow-black/60 ring-2 ring-white/10 group-hover:ring-amber-500/50 transition-all bg-[#0d0d14]"
                    style={{
                      backgroundImage: `url(${userImage})`,
                    }}
                  />
                  <Link
                    to="/userprofile/editprofile"
                    aria-label="Edit avatar"
                    className="absolute bottom-1.5 right-1.5 bg-[#1a1a24] hover:bg-amber-500 text-zinc-200 hover:text-zinc-950 border border-white/10 rounded-full p-2 shadow-lg opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all"
                  >
                    <span className="material-symbols-outlined text-lg">
                      edit
                    </span>
                  </Link>
                </div>

                {/* Info & Stats */}
                <div className="flex flex-col flex-1 gap-4 w-full min-w-0">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      {user?.role === "admin" && (
                        <span className="bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                          Studio Admin
                        </span>
                      )}
                      <span className="text-zinc-400 text-xs font-mono uppercase tracking-widest">
                        Personal Library
                      </span>
                    </div>
                    <h1 className="font-display text-white text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight truncate">
                      {userName}
                    </h1>
                    <p className="text-zinc-400 text-sm font-mono truncate">
                      @{userHandle}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 w-full border-t border-white/[0.06] pt-4">
                    {/* Stats */}
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col">
                        <span className="font-mono text-white font-bold text-lg">
                          {userPlaylists.length}
                        </span>
                        <span className="text-zinc-500 text-[11px] font-semibold uppercase tracking-wider">
                          Playlists
                        </span>
                      </div>
                      <div className="w-px h-7 bg-white/[0.08]" />
                      <div className="flex flex-col">
                        <span className="font-mono text-white font-bold text-lg">
                          {user?.likedSongs?.length || 0}
                        </span>
                        <span className="text-zinc-500 text-[11px] font-semibold uppercase tracking-wider">
                          Liked Songs
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link to="/library/newPlaylist">
                        <GlassButton
                          variant="primary"
                          size="sm"
                          className="gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            playlist_add
                          </span>
                          New Playlist
                        </GlassButton>
                      </Link>
                      <Link to="/userprofile/editprofile">
                        <GlassButton
                          variant="secondary"
                          size="sm"
                          className="gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            edit
                          </span>
                          Edit Profile
                        </GlassButton>
                      </Link>
                      <GlassButton
                        variant="ghost"
                        size="icon"
                        aria-label="Share profile"
                        onClick={handleShareProfile}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          ios_share
                        </span>
                      </GlassButton>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs & Content */}
            <div className="flex flex-col gap-6">
              {/* Tabs Navigation */}
              <div className="border-b border-white/[0.08] sticky top-0 bg-[#09090d]/90 backdrop-blur-xl z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 md:-mx-10 md:px-10 pt-2">
                <div className="flex gap-6 sm:gap-8 overflow-x-auto no-scrollbar">
                  {PROFILE_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => handleTabChange(tab.id)}
                      className="flex flex-col items-center gap-3 pb-3 group min-w-15 relative shrink-0"
                      type="button"
                    >
                      <span
                        className={`text-sm font-bold tracking-wide transition-colors ${
                          activeTab === tab.id
                            ? "text-white"
                            : "text-zinc-400 group-hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </span>
                      {activeTab === tab.id ? (
                        <motion.span
                          layoutId="activeTabIndicator"
                          className="absolute bottom-0 w-full h-0.5 bg-amber-500 rounded-t-full shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                        />
                      ) : (
                        <span className="absolute bottom-0 w-full h-0.5 bg-transparent group-hover:bg-white/10 rounded-t-full transition-colors" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="min-h-75"
                >
                  {activeTab === "playlists" && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5 text-left">
                      {/* Create New Card */}
                      <Link
                        to="/library/newPlaylist"
                        className="group cursor-pointer flex flex-col gap-3 text-left"
                      >
                        <div className="w-full aspect-square rounded-2xl bg-[#13131b] border-2 border-dashed border-white/10 group-hover:border-amber-500/60 group-hover:bg-amber-500/5 flex flex-col items-center justify-center transition-all duration-300 relative overflow-hidden">
                          <div className="size-12 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center group-hover:scale-110 group-hover:bg-amber-500 transition-all duration-300">
                            <span className="material-symbols-outlined text-amber-400 group-hover:text-zinc-950 text-2xl transition-colors">
                              add
                            </span>
                          </div>
                        </div>
                        <div>
                          <p className="text-white text-sm font-semibold group-hover:text-amber-400 transition-colors">
                            Create Playlist
                          </p>
                          <p className="text-zinc-500 text-xs mt-0.5">
                            New Collection
                          </p>
                        </div>
                      </Link>

                      {/* Playlist Cards */}
                      {userPlaylists.map((pl) => (
                        <motion.div
                          key={pl._id}
                          variants={itemVariants}
                          className="group cursor-pointer flex flex-col gap-3 text-left"
                        >
                          <Link to={`/playlist/${pl.playlistId || pl._id}`}>
                            <div className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-lg shadow-black/40 bg-[#13131b] border border-white/[0.06]">
                              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex items-center justify-center backdrop-blur-[2px]">
                                <span className="size-11 bg-amber-500 rounded-full flex items-center justify-center text-zinc-950 shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                                  <span className="material-symbols-outlined filled text-2xl">
                                    play_arrow
                                  </span>
                                </span>
                              </div>
                              {pl.imageURL ? (
                                <img
                                  src={getOptimizedImageUrl(pl.imageURL, {
                                    width: 400,
                                  })}
                                  alt={`${pl.name} playlist cover`}
                                  className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-[#161621]">
                                  <span className="material-symbols-outlined text-4xl text-white/20">
                                    music_note
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="mt-2.5">
                              <p className="text-white text-sm font-semibold truncate group-hover:text-amber-400 transition-colors">
                                {pl.name}
                              </p>
                              <p className="text-zinc-500 text-xs mt-0.5 truncate">
                                By {userName}
                              </p>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {activeTab === "albums" &&
                    (() => {
                      const allAlbums = Array.isArray(albumsData)
                        ? albumsData
                        : [];
                      if (allAlbums.length === 0) {
                        return (
                          <div className="flex flex-col items-center justify-center py-20 text-white/50">
                            <span className="material-symbols-outlined text-6xl mb-4 opacity-30">
                              album
                            </span>
                            <p className="text-lg">No albums available yet</p>
                          </div>
                        );
                      }
                      return (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                          {allAlbums.map((album) => (
                            <GlassCard
                              key={album._id}
                              image={album.imageURL}
                              title={album.name}
                              subtitle={
                                typeof album.artist === "object"
                                  ? album.artist?.name
                                  : album.artist
                              }
                              onClick={() => navigate(`/album/${album._id}`)}
                            />
                          ))}
                        </div>
                      );
                    })()}

                  {activeTab === "artists" &&
                    (() => {
                      const followedIds = user?.followedArtists || [];
                      const allArtists = Array.isArray(artistsData)
                        ? artistsData
                        : [];
                      const followed =
                        followedIds.length > 0
                          ? allArtists.filter((a) =>
                              followedIds.includes(a._id),
                            )
                          : [];

                      if (followed.length === 0) {
                        return (
                          <div className="flex flex-col items-center justify-center py-20 text-white/50">
                            <span className="material-symbols-outlined text-6xl mb-4 opacity-30">
                              person
                            </span>
                            <p className="text-lg">
                              Artists you follow will appear here
                            </p>
                            <GlassButton
                              variant="ghost"
                              size="sm"
                              className="mt-4"
                              onClick={() => navigate("/browse")}
                            >
                              Discover Artists
                            </GlassButton>
                          </div>
                        );
                      }

                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
                          {followed.map((artist) => (
                            <button
                              type="button"
                              key={artist._id}
                              className="flex flex-col items-center gap-3 group cursor-pointer text-left p-3 rounded-2xl hover:bg-white/[0.04] transition-colors"
                              onClick={() => navigate(`/artist/${artist._id}`)}
                            >
                              <div className="w-full aspect-square rounded-full overflow-hidden border-2 border-white/[0.08] group-hover:border-amber-500 transition-colors bg-[#13131b]">
                                <img
                                  src={getOptimizedImageUrl(artist.imageURL, { width: 320 })}
                                  alt={`${artist.name} portrait`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  loading="lazy"
                                />
                              </div>
                              <span className="font-semibold text-sm text-center truncate w-full text-zinc-200 group-hover:text-amber-400 transition-colors">
                                {artist.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      );
                    })()}

                  {activeTab === "liked" && (
                    <div className="w-full">
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5 w-full">
                        {favoriteSongs?.map((data, localIndex) => (
                          <motion.div
                            key={data._id}
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            whileHover={{ y: -4 }}
                            className="relative w-full bg-[#13131b] border border-white/[0.07] hover:border-amber-500/30 p-3 md:p-4 rounded-2xl shadow-lg transition-all group"
                          >
                            <button
                              type="button"
                              aria-label={`Play ${data.name} by ${displayArtist(data)}`}
                              onClick={() =>
                                addSongToContext(localIndex, favoriteSongs)
                              }
                              className="w-full text-left cursor-pointer"
                            >
                              {/* Image */}
                              <div className="relative w-full aspect-square rounded-xl overflow-hidden shadow-md mb-3 bg-[#0d0d14]">
                                <img
                                  src={getOptimizedImageUrl(data.imageURL, { width: 400 })}
                                  alt={`${data.name} by ${displayArtist(data)} cover`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <span className="w-11 h-11 rounded-full bg-amber-500 text-zinc-950 flex items-center justify-center shadow-lg">
                                    <span className="material-symbols-outlined filled text-2xl">
                                      play_arrow
                                    </span>
                                  </span>
                                </div>
                              </div>

                              {/* Info */}
                              <div className="flex flex-col items-start gap-0.5 w-full">
                                <p className="text-sm font-bold text-white truncate w-full group-hover:text-amber-400 transition-colors">
                                  {data.name}
                                </p>
                                <p className="text-xs text-zinc-400 font-medium truncate w-full">
                                  {displayArtist(data)}
                                </p>
                              </div>
                            </button>

                            {/* Remove Button */}
                            <button
                              type="button"
                              aria-label={`Remove ${data.name} from favorites`}
                              className="absolute top-3 right-3 p-1.5 aspect-square bg-black/65 hover:bg-red-500 text-amber-400 hover:text-white rounded-full backdrop-blur-md transition-all z-10 opacity-100 md:opacity-0 md:group-hover:opacity-100"
                              onClick={() => toggleLikeSong(data._id)}
                              title="Remove from favorites"
                            >
                              <span className="material-symbols-outlined filled text-base">
                                favorite
                              </span>
                            </button>
                          </motion.div>
                        ))}
                      </div>

                      {favoriteSongs?.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-20 text-zinc-400 text-center">
                          <div className="w-16 h-16 bg-white/[0.04] border border-white/[0.08] rounded-full flex items-center justify-center mb-4">
                            <span className="material-symbols-outlined text-3xl text-zinc-500">
                              favorite_border
                            </span>
                          </div>
                          <p className="text-lg font-bold text-white">
                            No liked songs yet
                          </p>
                          <p className="text-sm text-zinc-500 mt-1 max-w-xs">
                            Tap the heart icon on any track to keep your favorites right here.
                          </p>
                          <GlassButton
                            variant="ghost"
                            size="sm"
                            className="mt-4"
                            onClick={() => navigate("/browse")}
                          >
                            Explore Music
                          </GlassButton>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};

export default UserProfile;
