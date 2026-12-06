import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import { playlistsApi } from "../../services/api/playlists";
import { queryKeys } from "./queryKeys";

export const usePlaylists = (options = {}) => {
  return useQuery({
    queryKey: queryKeys.playlists.list(),
    queryFn: ({ signal }) => playlistsApi.getAll({ signal }),
    staleTime: 2 * 60 * 1000,
    ...options,
  });
};

export const usePlaylist = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.playlists.detail(id),
    queryFn: ({ signal }) => playlistsApi.getOne(id, { signal }),
    enabled: !!id,
    ...options,
  });
};

export const useSharedPlaylist = (shareId, options = {}) => {
  return useQuery({
    queryKey: queryKeys.playlists.share(shareId),
    queryFn: ({ signal }) => playlistsApi.getByShareId(shareId, { signal }),
    enabled: !!shareId,
    ...options,
  });
};

export const usePublicPlaylists = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.playlists.public(params),
    queryFn: ({ signal }) => playlistsApi.getPublic(params, { signal }),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

export const useCreatePlaylist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => playlistsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
      toast.success("Playlist created");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to create playlist");
    },
  });
};

export const useUpdatePlaylist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => playlistsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.playlists.detail(variables.id),
      });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update playlist");
    },
  });
};

export const useAddSongToPlaylist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, songId }) =>
      playlistsApi.addSong(playlistId, songId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.playlists.detail(variables.playlistId),
      });
      toast.success("Added to playlist");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to add song");
    },
  });
};

export const useRemoveSongFromPlaylist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, songId }) =>
      playlistsApi.removeSong(playlistId, songId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.playlists.detail(variables.playlistId),
      });
      toast.success("Removed from playlist");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to remove song");
    },
  });
};

export const useDeletePlaylist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => playlistsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
      toast.success("Playlist deleted");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to delete playlist");
    },
  });
};

export const useGenerateShareLink = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => playlistsApi.generateShareLink(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.playlists.detail(id),
      });
    },
  });
};

export const useRevokeShareLink = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => playlistsApi.revokeShareLink(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.playlists.detail(id),
      });
      toast.success("Share link revoked");
    },
  });
};
