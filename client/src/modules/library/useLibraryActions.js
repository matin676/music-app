import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { usersApi } from "@/services/api/users";
import useUserStore from "@/stores/useUserStore";
import useUIStore from "@/stores/useUIStore";
import { queryKeys } from "@/hooks/queries/queryKeys";

const pendingSongLikes = new Set();
const pendingArtistFollows = new Set();

export const useLibraryActions = () => {
  const queryClient = useQueryClient();
  const user = useUserStore((s) => s.user);
  const addToLikedSongs = useUserStore((s) => s.addToLikedSongs);
  const removeFromLikedSongs = useUserStore((s) => s.removeFromLikedSongs);
  const updateUser = useUserStore((s) => s.updateUser);
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  const openPlaylistPicker = useUIStore((s) => s.openPlaylistPicker);

  const isSongLiked = useCallback(
    (songId) => {
      if (!songId || !Array.isArray(user?.likedSongs)) return false;
      return user.likedSongs.some(
        (entry) => String(entry?._id || entry) === String(songId),
      );
    },
    [user?.likedSongs],
  );

  const isArtistFollowed = useCallback(
    (artistId) => {
      if (!artistId || !Array.isArray(user?.followedArtists)) return false;
      return user.followedArtists.some(
        (entry) => String(entry?._id || entry) === String(artistId),
      );
    },
    [user?.followedArtists],
  );

  const toggleLikeSong = useCallback(
    async (songId) => {
      if (!songId) return;
      const currentUser = useUserStore.getState().user;
      if (!currentUser?._id) {
        openAuthModal("login", { type: "like", data: songId });
        return;
      }

      const key = `${currentUser._id}:${songId}`;
      if (pendingSongLikes.has(key)) return;

      const wasLiked = (currentUser.likedSongs || []).some(
        (entry) => String(entry?._id || entry) === String(songId),
      );

      pendingSongLikes.add(key);
      if (wasLiked) removeFromLikedSongs(songId);
      else addToLikedSongs(songId);

      try {
        const res = await usersApi.toggleFavourite(currentUser._id, songId);
        const serverLiked = res?.user?.likedSongs;
        if (Array.isArray(serverLiked)) {
          updateUser({
            likedSongs: serverLiked.map((s) =>
              typeof s === "object" && s?._id ? s._id : s,
            ),
          });
        }
        queryClient.invalidateQueries({ queryKey: queryKeys.recommendations.all });
      } catch {
        if (wasLiked) addToLikedSongs(songId);
        else removeFromLikedSongs(songId);
        toast.error("Failed to update favourites");
      } finally {
        pendingSongLikes.delete(key);
      }
    },
    [addToLikedSongs, openAuthModal, queryClient, removeFromLikedSongs, updateUser],
  );

  const toggleFollowArtist = useCallback(
    async (artistId, artistName) => {
      if (!artistId) return;
      const currentUser = useUserStore.getState().user;
      if (!currentUser?._id) {
        openAuthModal("login", { type: "follow", data: artistId, name: artistName });
        return;
      }

      const key = `${currentUser._id}:${artistId}`;
      if (pendingArtistFollows.has(key)) return;

      const prevFollowed = currentUser.followedArtists || [];
      const prevIds = prevFollowed.map((e) => String(e?._id || e));
      const wasFollowing = prevIds.includes(String(artistId));
      const nextIds = wasFollowing
        ? prevIds.filter((id) => id !== String(artistId))
        : [...prevIds, String(artistId)];

      pendingArtistFollows.add(key);
      updateUser({ followedArtists: nextIds });

      try {
        const updated = await usersApi.toggleFavouriteArtist(
          currentUser._id,
          artistId,
        );
        if (Array.isArray(updated?.followedArtists)) {
          updateUser({
            followedArtists: updated.followedArtists.map((a) =>
              typeof a === "object" && a?._id ? a._id : a,
            ),
          });
        }
        queryClient.invalidateQueries({ queryKey: queryKeys.artists.detail(artistId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.artists.all });
        toast.success(
          wasFollowing
            ? `Unfollowed ${artistName || "artist"}`
            : `Following ${artistName || "artist"}`,
        );
      } catch {
        updateUser({ followedArtists: prevFollowed });
        toast.error("Failed to update follow status");
      } finally {
        pendingArtistFollows.delete(key);
      }
    },
    [openAuthModal, queryClient, updateUser],
  );

  const requestPlaylistPicker = useCallback(
    (song) => {
      if (!song?._id) return;
      const currentUser = useUserStore.getState().user;
      if (!currentUser?._id) {
        openAuthModal("login", {
          type: "addToPlaylist",
          data: song._id,
          song,
        });
        return;
      }
      openPlaylistPicker(song);
    },
    [openAuthModal, openPlaylistPicker],
  );

  return {
    isSongLiked,
    isArtistFollowed,
    toggleLikeSong,
    toggleFollowArtist,
    requestPlaylistPicker,
  };
};

export default useLibraryActions;
