/**
 * User Store - Zustand State for User Session
 *
 * Stores the normalized MongoDB user document directly on `user`
 * (`{ _id, name, email, imageURL, role, likedSongs, favouriteArtists, ... }`).
 */
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

const normalizeUser = (rawUser) => {
  if (!rawUser) return null;
  const unwrapped = rawUser.user || rawUser;
  if (!unwrapped || typeof unwrapped !== "object" || !unwrapped._id) {
    return null;
  }
  return unwrapped;
};

const useUserStore = create(
  devtools(
    persist(
      (set) => ({
        user: null,
        isAuthenticated: false,
        selectedGenres: [],
        selectedArtists: [],

        setUser: (rawUser) => {
          const normalized = normalizeUser(rawUser);
          set((state) => {
            const nextAuth = !!normalized;
            if (
              !normalized &&
              !state.user &&
              state.isAuthenticated === nextAuth
            ) {
              return state;
            }
            return { user: normalized, isAuthenticated: nextAuth };
          });
        },

        setSelectedGenres: (genres) => set({ selectedGenres: genres }),
        setSelectedArtists: (artists) => set({ selectedArtists: artists }),

        logout: () =>
          set({
            user: null,
            isAuthenticated: false,
            selectedGenres: [],
            selectedArtists: [],
          }),

        updateUser: (updates) =>
          set((state) => ({
            user: state.user ? { ...state.user, ...updates } : null,
          })),

        // Optimistic UI updates for liked songs
        addToLikedSongs: (songId) =>
          set((state) => {
            if (!state.user) return {};
            const likedSongs = state.user.likedSongs || [];
            if (likedSongs.includes(songId)) return {};
            return {
              user: { ...state.user, likedSongs: [...likedSongs, songId] },
            };
          }),

        removeFromLikedSongs: (songId) =>
          set((state) => {
            if (!state.user) return {};
            return {
              user: {
                ...state.user,
                likedSongs: (state.user.likedSongs || []).filter(
                  (id) => id !== songId,
                ),
              },
            };
          }),
      }),
      {
        name: "user-storage",
        partialize: (state) => ({
          user: state.user
            ? {
                _id: state.user._id,
                name: state.user.name,
                email: state.user.email,
                imageURL: state.user.imageURL,
                role: state.user.role,
                likedSongs: state.user.likedSongs || [],
                favouriteArtists: state.user.favouriteArtists || [],
                followedArtists: state.user.followedArtists || [],
              }
            : null,
          isAuthenticated: state.isAuthenticated,
          selectedGenres: state.selectedGenres,
          selectedArtists: state.selectedArtists,
        }),
      },
    ),
  ),
);

export default useUserStore;
