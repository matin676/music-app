import { Suspense } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { AnimatePresence, LayoutGroup, MotionConfig } from "framer-motion";

import { Pages } from "@/app/routes";
import { ShellLayout, Loader, ErrorBoundary } from "@/modules/shared";
import { ProtectedRoute, useAuth } from "@/modules/auth";
import { AudioController } from "@/modules/playback";

function AuthSessionSync() {
  useAuth();
  return null;
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="app-container bg-black min-h-screen">
          <AuthSessionSync />
          <AudioController />

          <ErrorBoundary message="Something went wrong loading this page.">
            <Suspense
              fallback={
                <div className="h-screen w-full flex items-center justify-center bg-black">
                  <Loader />
                </div>
              }
            >
              <AnimatePresence mode="wait">
                <Routes>
                <Route path="/welcome" element={<Pages.WelcomeScreen />} />
                <Route path="/player" element={<Pages.ExpandedPlayer />} />

                {/* Main Studio Shell */}
                <Route element={<ShellLayout />}>
                  <Route path="/" element={<Pages.ListenPage />} />
                  <Route path="/home" element={<Navigate to="/" replace />} />
                  <Route path="/browse" element={<Pages.BrowsePage />} />
                  <Route
                    path="/explore"
                    element={<Navigate to="/browse" replace />}
                  />
                  <Route path="/artist/:id" element={<Pages.ArtistProfile />} />
                  <Route path="/album/:id" element={<Pages.AlbumView />} />
                  <Route
                    path="/playlist/share/:shareId"
                    element={<Pages.PlaylistSongs isShared />}
                  />

                  <Route element={<ProtectedRoute />}>
                    <Route
                      path="/library"
                      element={<Navigate to="/userprofile" replace />}
                    />
                    <Route
                      path="/playlist/:id"
                      element={<Pages.PlaylistSongs />}
                    />
                    <Route
                      path="/library/playlistSongs/:id"
                      element={<Navigate to="/playlist/:id" replace />}
                    />
                    <Route
                      path="/library/newPlaylist"
                      element={<Pages.AddNewPlaylist />}
                    />
                    <Route
                      path="/userprofile"
                      element={<Pages.UserProfile />}
                    />
                    <Route
                      path="/userprofile/editprofile"
                      element={<Pages.EditProfile />}
                    />
                    <Route
                      path="/onboarding/genres"
                      element={<Pages.GenreSelection />}
                    />
                    <Route
                      path="/onboarding/artists"
                      element={<Pages.ArtistSelection />}
                    />
                    <Route
                      path="/welcome-back"
                      element={<Pages.WelcomeBack />}
                    />
                  </Route>
                </Route>

                {/* Admin Studio */}
                <Route element={<ProtectedRoute adminOnly />}>
                  <Route
                    path="/admin"
                    element={
                      <ErrorBoundary message="Something went wrong in the admin studio.">
                        <Pages.AdminLayout />
                      </ErrorBoundary>
                    }
                  >
                    <Route index element={<Pages.AdminDashboard />} />
                    <Route
                      path="analytics"
                      element={<Pages.AdminDashboard />}
                    />
                    <Route path="users" element={<Pages.DashboardUsers />} />
                    <Route path="songs" element={<Pages.DashboardSongs />} />
                    <Route
                      path="songs/upload"
                      element={<Pages.SongUploadForm />}
                    />
                    <Route
                      path="artists"
                      element={<Pages.DashboardArtists />}
                    />
                    <Route
                      path="artists/new"
                      element={<Pages.DashboardNewArtist />}
                    />
                    <Route path="albums" element={<Pages.DashboardAlbums />} />
                    <Route
                      path="albums/:id"
                      element={<Pages.AdminAlbumDetails />}
                    />
                    <Route
                      path="albums/new"
                      element={<Pages.DashboardNewAlbum />}
                    />
                    <Route
                      path="promotions"
                      element={<Pages.AdminPromotions />}
                    />
                  </Route>
                </Route>
                <Route
                  path="/dashboard/*"
                  element={<Navigate to="/admin" replace />}
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </AnimatePresence>
            </Suspense>
          </ErrorBoundary>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

export default App;
