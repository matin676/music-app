import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { albumsApi } from "../../services/api/albums";
import { queryKeys } from "./queryKeys";

export const useAlbums = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.albums.list(params),
    queryFn: ({ signal }) => albumsApi.getAll(params, { signal }),
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

export const useAlbum = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.albums.detail(id),
    queryFn: ({ signal }) => albumsApi.getOne(id, { signal }),
    enabled: !!id,
    ...options,
  });
};

export const useCreateAlbum = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => albumsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.albums.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("Album created");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to create album");
    },
  });
};

export const useUpdateAlbum = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => albumsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.albums.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.songs.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.albums.detail(variables.id),
      });
      toast.success("Album updated");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update album");
    },
  });
};

export const useDeleteAlbum = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => albumsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.albums.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.songs.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to delete album");
    },
  });
};
