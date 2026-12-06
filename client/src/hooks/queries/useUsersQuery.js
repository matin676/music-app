import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { usersApi } from "../../services/api/users";
import { queryKeys } from "./queryKeys";

export const useUsers = (options = {}) => {
  return useQuery({
    queryKey: queryKeys.users.list(),
    queryFn: ({ signal }) => usersApi.getAll({}, { signal }),
    staleTime: 2 * 60 * 1000,
    ...options,
  });
};

export const useUpdateUserRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }) => usersApi.updateRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success("User role updated");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update role");
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId) => usersApi.delete(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success("User deleted");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to delete user");
    },
  });
};

export const useToggleFavourite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, songId }) =>
      usersApi.toggleFavourite(userId, songId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
  });
};

export const usePlayHistory = (userId, limit = 50, options = {}) => {
  return useQuery({
    queryKey: queryKeys.users.history(userId, limit),
    queryFn: ({ signal }) => usersApi.getPlayHistory(userId, limit, { signal }),
    enabled: !!userId,
    staleTime: 60 * 1000,
    ...options,
  });
};

export const useClearPlayHistory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId) => usersApi.clearPlayHistory(userId),
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.history(userId, 50),
      });
      toast.success("Listening history cleared");
    },
  });
};
