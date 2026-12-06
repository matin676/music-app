import { useQuery, useQueryClient } from "@tanstack/react-query";
import { discoverApi } from "../../services/api/discover";
import { queryKeys } from "./queryKeys";

/**
 * Fetches the consolidated home discovery payload in a single round-trip
 * and seeds secondary song/artist/album/playlist caches for instant route switches.
 */
export const useDiscoverFeed = (options = {}) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: queryKeys.discover.home(),
    queryFn: async ({ signal }) => {
      const feed = await discoverApi.getHomeFeed({ signal });
      if (feed) {
        if (Array.isArray(feed.artists) && feed.artists.length > 0) {
          queryClient.setQueryData(
            queryKeys.artists.list({ sort: "popularity" }),
            feed.artists,
          );
          for (const artist of feed.artists) {
            if (artist?._id) {
              queryClient.setQueryData(
                queryKeys.artists.detail(artist._id),
                (prev) => prev || artist,
              );
            }
          }
        }
        if (Array.isArray(feed.albums) && feed.albums.length > 0) {
          queryClient.setQueryData(queryKeys.albums.list({}), feed.albums);
          for (const album of feed.albums) {
            if (album?._id) {
              queryClient.setQueryData(
                queryKeys.albums.detail(album._id),
                (prev) => prev || album,
              );
            }
          }
        }
        if (Array.isArray(feed.trending) && feed.trending.length > 0) {
          queryClient.setQueryData(
            queryKeys.songs.list({ limit: 12, sort: "popularity", isPublic: true }),
            feed.trending,
          );
        }
      }
      return feed;
    },
    staleTime: 2 * 60 * 1000,
    ...options,
  });
};
