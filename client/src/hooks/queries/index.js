export { queryKeys } from "./queryKeys";
export { useDiscoverFeed } from "./useDiscoverQuery";

export {
  useSongs,
  usePaginatedSongs,
  useInfiniteSongs,
  useSong,
  useTrendingSongs,
  useNewArrivals,
  useSongStats,
  useCreateSong,
  useUpdateSong,
  useDeleteSong,
} from "./useSongsQuery";

export {
  useArtists,
  useArtist,
  useCreateArtist,
  useUpdateArtist,
  useDeleteArtist,
} from "./useArtistsQuery";

export {
  useAlbums,
  useAlbum,
  useCreateAlbum,
  useUpdateAlbum,
  useDeleteAlbum,
} from "./useAlbumsQuery";

export {
  usePlaylists,
  usePlaylist,
  useSharedPlaylist,
  usePublicPlaylists,
  useCreatePlaylist,
  useUpdatePlaylist,
  useAddSongToPlaylist,
  useRemoveSongFromPlaylist,
  useDeletePlaylist,
  useGenerateShareLink,
  useRevokeShareLink,
} from "./usePlaylistsQuery";

export {
  useUsers,
  useUpdateUserRole,
  useDeleteUser,
  useToggleFavourite,
  usePlayHistory,
  useClearPlayHistory,
} from "./useUsersQuery";

export {
  useRecommendations,
  useSimilarSongs,
} from "./useRecommendationsQuery";

export { useStats } from "./useStatsQuery";
