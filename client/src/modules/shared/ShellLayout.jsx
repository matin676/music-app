import { Suspense, lazy } from "react";
import { Outlet } from "react-router-dom";
import usePlayerStore from "@/stores/usePlayerStore";
import useUIStore from "@/stores/useUIStore";
import StudioHeader from "./StudioHeader";
import MobileNav from "./MobileNav";
import Loader from "./Loader";
import ErrorBoundary from "./ErrorBoundary";
import { AcousticDock, SessionDeck } from "@/modules/playback";

const QueuePanel = lazy(() => import("@/modules/playback/QueuePanel"));
const CommandPalette = lazy(() => import("@/modules/discover/CommandPalette"));
const AddToPlaylistModal = lazy(
  () => import("@/modules/library/AddToPlaylistModal"),
);
const AuthModal = lazy(() => import("@/modules/auth/AuthModal"));
const ShortcutsModal = lazy(() => import("./ShortcutsModal"));

/**
 * ShellLayout - Pure Dark AMOLED Studio Console & Floating Acoustic Stage
 */
const ShellLayout = () => {
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isQueueOpen = usePlayerStore((state) => state.isQueueOpen);
  const isAuthModalOpen = useUIStore((s) => s.isAuthModalOpen);
  const closeAuthModal = useUIStore((s) => s.closeAuthModal);
  const isShortcutsOpen = useUIStore((s) => s.isShortcutsOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const isCommandPaletteOpen = useUIStore((s) => s.isCommandPaletteOpen);
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const pendingPlaylistSong = useUIStore((s) => s.pendingPlaylistSong);
  const closePlaylistPicker = useUIStore((s) => s.closePlaylistPicker);

  const hasPlayer = Boolean(currentSong);

  return (
    <div className="flex w-full h-screen text-white overflow-hidden relative bg-black selection:bg-teal-500/30 selection:text-teal-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-teal-500 focus:text-black focus:font-bold"
      >
        Skip to content
      </a>

      <StudioHeader />

      <div className="relative z-10 flex w-full h-full min-w-0">
        <main
          id="main-content"
          className={`flex-1 overflow-y-auto scrollbar-hide scroll-smooth relative pt-16 bg-black ${
            hasPlayer ? "pb-42 md:pb-28" : "pb-24 md:pb-8"
          }`}
        >
          <ErrorBoundary message="Unable to render this view.">
            <Suspense
              fallback={
                <div className="min-h-[60vh] w-full flex items-center justify-center bg-black">
                  <Loader />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>

        <SessionDeck />
      </div>

      {/* Floating Acoustic Transport Capsule */}
      <div className="fixed bottom-20 md:bottom-0 left-0 right-0 z-50 pointer-events-none">
        <div className="pointer-events-auto">
          <AcousticDock />
        </div>
      </div>

      {isQueueOpen && (
        <Suspense fallback={null}>
          <QueuePanel />
        </Suspense>
      )}

      <MobileNav />

      {isCommandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
          />
        </Suspense>
      )}

      {pendingPlaylistSong && (
        <Suspense fallback={null}>
          <AddToPlaylistModal
            song={pendingPlaylistSong}
            closeModal={closePlaylistPicker}
          />
        </Suspense>
      )}

      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} />
        </Suspense>
      )}

      {isShortcutsOpen && (
        <Suspense fallback={null}>
          <ShortcutsModal
            isOpen={isShortcutsOpen}
            onClose={() => setShortcutsOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default ShellLayout;
