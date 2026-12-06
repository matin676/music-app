import { lazy } from "react";

// Route chunk loaders exported so navigation links can prefetch on hover/focus
export const routeLoaders = {
  "/": () => import("@/modules/discover/ListenPage"),
  "/browse": () => import("@/modules/discover/BrowsePage"),
  "/artist": () => import("@/modules/catalog/ArtistProfile"),
  "/album": () => import("@/modules/catalog/AlbumView"),
  "/playlist": () => import("@/modules/library/PlaylistSongs"),
  "/library/newPlaylist": () => import("@/modules/library/AddNewPlaylist"),
  "/userprofile": () => import("@/modules/library/UserProfile"),
  "/userprofile/editprofile": () => import("@/modules/library/EditProfile"),
  "/player": () => import("@/modules/playback/ExpandedPlayer"),
  "/welcome": () => import("@/modules/onboarding/WelcomeScreen"),
  "/onboarding/genres": () => import("@/modules/onboarding/GenreSelection"),
  "/onboarding/artists": () => import("@/modules/onboarding/ArtistSelection"),
  "/welcome-back": () => import("@/modules/onboarding/WelcomeBack"),
  "/admin": () => import("@/modules/studio/AdminLayout"),
  "/admin/analytics": () => import("@/modules/studio/AdminDashboard"),
  "/admin/songs": () => import("@/modules/studio/DashboardSongs"),
  "/admin/songs/upload": () => import("@/modules/studio/SongUploadForm"),
  "/admin/artists": () => import("@/modules/studio/DashboardArtists"),
  "/admin/artists/new": () => import("@/modules/studio/DashboardNewArtist"),
  "/admin/albums": () => import("@/modules/studio/DashboardAlbums"),
  "/admin/albums/new": () => import("@/modules/studio/DashboardNewAlbum"),
  "/admin/albums/detail": () => import("@/modules/studio/AdminAlbumDetails"),
  "/admin/users": () => import("@/modules/studio/DashboardUsers"),
  "/admin/promotions": () => import("@/modules/studio/AdminPromotions"),
};

const prefetched = new Set();

export const prefetchRoute = (path) => {
  if (!path || typeof path !== "string") return;
  const clean = path.split("?")[0];
  const loaderKey =
    routeLoaders[clean]
      ? clean
      : Object.keys(routeLoaders).find(
          (k) => k !== "/" && clean.startsWith(k),
        );
  if (!loaderKey || prefetched.has(loaderKey)) return;
  prefetched.add(loaderKey);
  routeLoaders[loaderKey]().catch(() => {
    prefetched.delete(loaderKey);
  });
};

export const Pages = {
  ListenPage: lazy(routeLoaders["/"]),
  BrowsePage: lazy(routeLoaders["/browse"]),
  ArtistProfile: lazy(routeLoaders["/artist"]),
  AlbumView: lazy(routeLoaders["/album"]),
  PlaylistSongs: lazy(routeLoaders["/playlist"]),
  AddNewPlaylist: lazy(routeLoaders["/library/newPlaylist"]),
  UserProfile: lazy(routeLoaders["/userprofile"]),
  EditProfile: lazy(routeLoaders["/userprofile/editprofile"]),
  ExpandedPlayer: lazy(routeLoaders["/player"]),
  WelcomeScreen: lazy(routeLoaders["/welcome"]),
  GenreSelection: lazy(routeLoaders["/onboarding/genres"]),
  ArtistSelection: lazy(routeLoaders["/onboarding/artists"]),
  WelcomeBack: lazy(routeLoaders["/welcome-back"]),
  AdminLayout: lazy(routeLoaders["/admin"]),
  AdminDashboard: lazy(routeLoaders["/admin/analytics"]),
  DashboardSongs: lazy(routeLoaders["/admin/songs"]),
  SongUploadForm: lazy(routeLoaders["/admin/songs/upload"]),
  DashboardArtists: lazy(routeLoaders["/admin/artists"]),
  DashboardNewArtist: lazy(routeLoaders["/admin/artists/new"]),
  DashboardAlbums: lazy(routeLoaders["/admin/albums"]),
  DashboardNewAlbum: lazy(routeLoaders["/admin/albums/new"]),
  AdminAlbumDetails: lazy(routeLoaders["/admin/albums/detail"]),
  DashboardUsers: lazy(routeLoaders["/admin/users"]),
  AdminPromotions: lazy(routeLoaders["/admin/promotions"]),
};
