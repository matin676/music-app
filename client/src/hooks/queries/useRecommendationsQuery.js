import { useQuery } from "@tanstack/react-query";
import { recommendationsApi } from "../../services/api/recommendations";
import { queryKeys } from "./queryKeys";

export const useRecommendations = (limit = 20, options = {}) => {
  return useQuery({
    queryKey: queryKeys.recommendations.personalized(limit),
    queryFn: ({ signal }) =>
      recommendationsApi.getRecommendations(limit, { signal }),
    staleTime: 10 * 60 * 1000,
    ...options,
  });
};

export const useSimilarSongs = (songId, limit = 10, options = {}) => {
  return useQuery({
    queryKey: queryKeys.recommendations.similar(songId, limit),
    queryFn: ({ signal }) =>
      recommendationsApi.getSimilarSongs(songId, limit, { signal }),
    enabled: !!songId,
    staleTime: 15 * 60 * 1000,
    ...options,
  });
};
