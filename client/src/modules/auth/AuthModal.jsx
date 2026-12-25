import { motion, AnimatePresence } from "framer-motion";
import useUIStore from "@/stores/useUIStore";
import { useLibraryActions } from "@/modules/library/useLibraryActions";
import { MODAL_OVERLAY_VARIANTS, MODAL_CARD_VARIANTS } from "@/utils/motion";
import { useGoogleAuth } from "./useGoogleAuth";

const GoogleMark = () => (
  <svg
    className="shrink-0"
    viewBox="0 0 24 24"
    width="18"
    height="18"
    aria-hidden="true"
  >
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const CONTEXT_COPY = {
  like: "Sign in with Google to save this track to your favourites.",
  follow: "Sign in with Google to follow this artist and track releases.",
  addToPlaylist: "Sign in with Google to add this track to a playlist.",
};

const AuthModal = ({ isOpen, onClose }) => {
  const pendingAction = useUIStore((s) => s.pendingAction);
  const consumePendingAction = useUIStore((s) => s.consumePendingAction);
  const openPlaylistPicker = useUIStore((s) => s.openPlaylistPicker);
  const { toggleLikeSong, toggleFollowArtist } = useLibraryActions();
  const { signInWithGoogle, isLoading, error } = useGoogleAuth();

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose();
    }
  };

  const handleGoogleSignIn = () => {
    signInWithGoogle({
      onSuccess: async () => {
        const pending = consumePendingAction();
        onClose();
        if (!pending) return;

        if (pending.type === "like" && pending.data) {
          await toggleLikeSong(pending.data);
        } else if (pending.type === "follow" && pending.data) {
          await toggleFollowArtist(pending.data, pending.name);
        } else if (
          (pending.type === "addToPlaylist" ||
            pending.type === "add to playlist") &&
          pending.song
        ) {
          openPlaylistPicker(pending.song);
        }
      },
    });
  };

  const contextMessage =
    (pendingAction?.type && CONTEXT_COPY[pendingAction.type]) ||
    "Sign in with your Google account to save favourites, follow artists, build playlists, and sync history across devices.";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-600 bg-black/84 backdrop-blur-xl flex items-center justify-center p-4"
          variants={MODAL_OVERLAY_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={handleBackdropClick}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            className="relative w-full max-w-md rounded-[28px] bg-surface-low border border-white/12 p-8 shadow-[0_28px_80px_rgba(0,0,0,0.95)]"
            variants={MODAL_CARD_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <button
              type="button"
              aria-label="Close authentication modal"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-surface-card hover:bg-surface-high border border-white/8 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              onClick={onClose}
              disabled={isLoading}
            >
              <span className="material-symbols-outlined text-[20px]">
                close
              </span>
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-full bg-teal-500 text-black flex items-center justify-center shadow-[0_0_24px_rgba(20,184,166,0.34)]">
                <span className="material-symbols-outlined text-2xl filled">
                  graphic_eq
                </span>
              </div>
              <div>
                <p className="font-display font-bold text-white text-lg tracking-tight">
                  Apna Player
                </p>
                <p className="text-xs text-zinc-400">Personal Listening Studio</p>
              </div>
            </div>

            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-extrabold text-white tracking-tight mb-2"
            >
              Continue with Google
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed mb-6">
              {contextMessage}
            </p>

            {error && (
              <div
                className="mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full h-12 rounded-full bg-white hover:bg-zinc-100 text-black font-bold text-sm flex items-center justify-center gap-3 shadow-lg transition-all disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <GoogleMark />
              )}
              <span>
                {isLoading ? "Connecting Google..." : "Sign in with Google"}
              </span>
            </button>

            <p className="text-[11px] text-zinc-500 text-center mt-4">
              Your requested action resumes automatically after sign-in.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
