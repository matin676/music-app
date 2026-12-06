import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { artistsApi } from "../../services/api/artists";
import { queryKeys } from "./queryKeys";

export const useArtists = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.artists.list(params),
    queryFn: ({ signal }) => artistsApi.getAll(params, { signal }),
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

export const useArtist = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.artists.detail(id),
    queryFn: ({ signal }) => artistsApi.getOne(id, { signal }),
    enabled: !!id,
    ...options,
  });
};

export const useCreateArtist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => artistsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.artists.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("Artist created");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to create artist");
    },
  });
};

export const useUpdateArtist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => artistsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.artists.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.songs.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.albums.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.artists.detail(variables.id),
      });
      toast.success("Artist updated");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update artist");
    },
  });
};

export const useDeleteArtist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => artistsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.artists.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.songs.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.albums.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to delete artist");
    },
  });
};
