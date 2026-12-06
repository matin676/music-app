import { useQuery } from "@tanstack/react-query";
import apiClient from "../../services/api/client";
import { queryKeys } from "./queryKeys";

export const useStats = (range = "7d", options = {}) => {
  return useQuery({
    queryKey: queryKeys.admin.stats(range),
    queryFn: async ({ signal }) => {
      const response = await apiClient.get("/api/admin/stats", {
        params: { range },
        signal,
      });
      return response.data;
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    ...options,
  });
};
