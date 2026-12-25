import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import { songsApi } from "../../services/api/songs";
import { queryKeys } from "./queryKeys";

const EMPTY_SONGS = [];

/**
 * Fetch songs list (returns flat Song[]) with AbortController signal forwarding.
 */
export const useSongs = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.songs.list(params),
    queryFn: ({ signal }) => songsApi.getAll(params, { signal }),
    select: (result) => result?.data || EMPTY_SONGS,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

/**
 * Fetch paginated songs ({ data, pagination }) for tables/admin lists.
 */
export const usePaginatedSongs = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.songs.paginated(params),
    queryFn: ({ signal }) => songsApi.getAll(params, { signal }),
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
    ...options,
  });
};

/**
 * Infinite scroll song query.
 */
export const useInfiniteSongs = (params = {}, options = {}) => {
  return useInfiniteQuery({
    queryKey: queryKeys.songs.infinite(params),
    queryFn: ({ pageParam = 1, signal }) =>
      songsApi.getAll({ ...params, page: pageParam }, { signal }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (!lastPage?.pagination) return undefined;
      const { page, totalPages } = lastPage.pagination;
      return page < totalPages ? page + 1 : undefined;
    },
    placeholderData: keepPreviousData,
    ...options,
  });
};

export const useSong = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.songs.detail(id),
    queryFn: ({ signal }) => songsApi.getOne(id, { signal }),
    enabled: !!id,
    ...options,
  });
};

export const useTrendingSongs = (limit = 10, options = {}) => {
  return useQuery({
    queryKey: queryKeys.songs.trending(limit),
    queryFn: ({ signal }) => songsApi.getTrending(limit, { signal }),
    staleTime: 10 * 60 * 1000,
    ...options,
  });
};

export const useNewArrivals = (limit = 10, options = {}) => {
  return useQuery({
    queryKey: queryKeys.songs.newArrivals(limit),
    queryFn: ({ signal }) => songsApi.getNewArrivals(limit, { signal }),
    staleTime: 10 * 60 * 1000,
    ...options,
  });
};

export const useSongStats = (options = {}) => {
  return useQuery({
    queryKey: queryKeys.songs.stats(),
    queryFn: ({ signal }) => songsApi.getStats({ signal }),
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

export const useCreateSong = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (songData) => songsApi.create(songData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.songs.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.artists.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("Song created successfully");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to create song");
    },
  });
};

export const useUpdateSong = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => songsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.songs.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.artists.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.songs.detail(variables.id),
      });
      toast.success("Song updated");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update song");
    },
  });
};

export const useDeleteSong = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => songsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.songs.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.artists.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to delete song");
    },
  });
};
