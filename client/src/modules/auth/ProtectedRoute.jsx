import { Link, Navigate, Outlet } from "react-router-dom";
import useUserStore from "@/stores/useUserStore";
import { useGoogleAuth } from "./useGoogleAuth";

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user } = useUserStore();
  const { signInWithGoogle, isLoading, error } = useGoogleAuth();

  if (!user) {
    return (
      <section className="min-h-[60vh] w-full flex items-center justify-center px-4 py-12 bg-black">
        <div className="w-full max-w-md rounded-[28px] bg-surface-low border border-white/10 p-8 text-center shadow-2xl">
          <div className="w-13 h-13 mx-auto mb-4 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">lock</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white mb-2">
            Sign in required
          </h1>
          <p className="text-sm text-zinc-400 mb-6">
            Sign in with your Google account to view this studio section and
            manage your library.
          </p>

          {error && (
            <div
              className="mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300"
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              disabled={isLoading}
              className="w-full h-11 rounded-full bg-teal-500 hover:bg-teal-400 text-black font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
              ) : (
                <span className="material-symbols-outlined text-lg">login</span>
              )}
              <span>{isLoading ? "Signing in..." : "Continue with Google"}</span>
            </button>
            <Link
              to="/"
              className="text-sm font-medium text-zinc-400 hover:text-white transition"
            >
              Back to Discover
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children ?? <Outlet />;
};

export default ProtectedRoute;
