import { useState, useRef, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import useUserStore from "@/stores/useUserStore";
import usePlayerStore from "@/stores/usePlayerStore";
import useUIStore from "@/stores/useUIStore";
import { useGoogleAuth } from "@/modules/auth/useGoogleAuth";
import { prefetchRoute } from "@/app/routes";

/**
 * StudioHeader — Unified Architectural Command Ribbon
 *
 * Replaces traditional left sidebar + top bar with a clean single-row command rail:
 * Brand • Workspace Tabs (with route chunk prefetching) • ⌘K Search • Live Deck & Auth
 */
const StudioHeader = () => {
  const user = useUserStore((s) => s.user);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const toggleQueue = usePlayerStore((s) => s.toggleQueue);
  const isSessionDeckOpen = useUIStore((s) => s.isSessionDeckOpen);
  const toggleSessionDeck = useUIStore((s) => s.toggleSessionDeck);
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const toggleShortcuts = useUIStore((s) => s.toggleShortcuts);
  const { signInWithGoogle, signOutUser, isLoading: isAuthBusy } =
    useGoogleAuth();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user?.role === "admin";

  const navItems = [
    { path: "/", label: "Listen", icon: "graphic_eq", end: true },
    { path: "/browse", label: "Explore", icon: "explore" },
    { path: "/userprofile", label: "Library", icon: "library_music" },
    ...(isAdmin
      ? [{ path: "/admin", label: "Studio", icon: "admin_panel_settings" }]
      : []),
  ];

  useEffect(() => {
    const mainEl = document.getElementById("main-content");
    if (!mainEl) return;
    const handleScroll = () => setIsScrolled(mainEl.scrollTop > 12);
    mainEl.addEventListener("scroll", handleScroll, { passive: true });
    return () => mainEl.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await signOutUser();
    setIsMenuOpen(false);
    navigate("/", { replace: true });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 h-16 px-4 md:px-6 flex items-center justify-between gap-3 transition-all duration-200 ${
        isScrolled
          ? "bg-[#0a0a0f]/92 backdrop-blur-xl border-b border-white/8 shadow-lg shadow-black/25"
          : "bg-linear-to-b from-background-dark/95 via-background-dark/70 to-transparent border-b border-white/4"
      }`}
    >
      {/* Left: Brand + Workspace Navigation */}
      <div className="flex items-center gap-4 lg:gap-6 min-w-0">
        <NavLink
          to="/"
          onMouseEnter={() => prefetchRoute("/")}
          className="flex items-center gap-2.5 group shrink-0"
          aria-label="Apna Player Home"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-zinc-950 flex items-center justify-center shadow-[0_4px_18px_rgba(245,158,11,0.3)] group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[20px] filled">
              graphic_eq
            </span>
          </div>
          <span className="hidden sm:inline font-display font-extrabold text-base tracking-tight text-white">
            Apna Player
          </span>
        </NavLink>

        <nav
          aria-label="Primary Workspace"
          className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-white/4 border border-white/6"
        >
          {navItems.map((item) => {
            const isActive = item.end
              ? location.pathname === "/"
              : location.pathname.startsWith(item.path);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onMouseEnter={() => prefetchRoute(item.path)}
                onFocus={() => prefetchRoute(item.path)}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? "text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="studioHeaderNavPill"
                    className="absolute inset-0 rounded-lg bg-amber-500 shadow-sm"
                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                  />
                )}
                <span
                  className={`material-symbols-outlined text-[16px] relative z-10 ${
                    isActive ? "filled" : ""
                  }`}
                >
                  {item.icon}
                </span>
                <span className="relative z-10">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Center: Command Search Trigger */}
      <button
        type="button"
        onClick={() => setCommandPaletteOpen(true)}
        onMouseEnter={() => prefetchRoute("/browse")}
        aria-label="Open Command Search"
        className="flex-1 max-w-md h-10 px-3.5 rounded-xl bg-white/5 hover:bg-white/8 border border-white/8 hover:border-amber-500/40 flex items-center justify-between gap-2 text-zinc-400 hover:text-zinc-200 transition-all cursor-pointer group"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="material-symbols-outlined text-[18px] text-zinc-500 group-hover:text-amber-400 transition-colors">
            search
          </span>
          <span className="text-xs sm:text-sm truncate">
            Jump to tracks, artists, albums...
          </span>
        </span>
        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-white/6 border border-white/10 font-mono text-[10px] text-zinc-400 shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* Right: Deck Toggle, Shortcuts, Auth/Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {currentSong && (
          <>
            <button
              type="button"
              onClick={toggleSessionDeck}
              aria-label="Toggle Live Session Deck"
              title="Live Session Deck (Q)"
              className={`hidden xl:flex h-9 px-3 rounded-xl items-center gap-1.5 text-xs font-semibold border transition-colors ${
                isSessionDeckOpen
                  ? "bg-amber-500/15 border-amber-500/35 text-amber-300"
                  : "bg-white/4 border-white/8 text-zinc-300 hover:text-white hover:bg-white/8"
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">
                dock_to_left
              </span>
              <span>Deck</span>
            </button>

            <button
              type="button"
              onClick={toggleQueue}
              aria-label="Open Queue"
              title="Up Next Queue (Q)"
              className={`xl:hidden w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
                isQueueOpen
                  ? "bg-amber-500/15 border-amber-500/35 text-amber-300"
                  : "bg-white/4 border-white/8 text-zinc-300 hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                queue_music
              </span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={toggleShortcuts}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          className="hidden sm:flex w-9 h-9 rounded-xl bg-white/4 hover:bg-white/8 border border-white/8 text-zinc-400 hover:text-white items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">
            keyboard
          </span>
        </button>

        {user ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen((v) => !v)}
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/8 transition-all cursor-pointer"
            >
              <img
                src={user.imageURL || user.photoURL || "/logo192.png"}
                alt={user.name || "User"}
                className="w-7 h-7 rounded-full object-cover border border-white/15"
                referrerPolicy="no-referrer"
              />
              <span className="hidden lg:inline text-xs font-semibold text-zinc-100 max-w-28 truncate">
                {user.name?.split(" ")[0] || "Account"}
              </span>
              <span
                className={`material-symbols-outlined text-[17px] text-zinc-400 transition-transform ${
                  isMenuOpen ? "rotate-180" : ""
                }`}
              >
                expand_more
              </span>
            </button>

            <AnimatePresence>
              {isMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#16161f] border border-white/12 shadow-2xl overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-white/8">
                    <p className="text-sm font-bold text-white truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-zinc-400 truncate">
                      {user.email}
                    </p>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onMouseEnter={() => prefetchRoute("/userprofile")}
                      onClick={() => {
                        setIsMenuOpen(false);
                        navigate("/userprofile");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/8 hover:text-white transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px] text-amber-400">
                        library_music
                      </span>
                      Your Library
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onMouseEnter={() =>
                        prefetchRoute("/userprofile/editprofile")
                      }
                      onClick={() => {
                        setIsMenuOpen(false);
                        navigate("/userprofile/editprofile");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/8 hover:text-white transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px] text-zinc-400">
                        manage_accounts
                      </span>
                      Edit Profile
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onMouseEnter={() => prefetchRoute("/admin")}
                        onClick={() => {
                          setIsMenuOpen(false);
                          navigate("/admin");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-amber-300 hover:bg-amber-500/12 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          admin_panel_settings
                        </span>
                        Admin Studio
                      </button>
                    )}

                    <div className="my-1 border-t border-white/8" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-400 hover:bg-red-500/12 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        logout
                      </span>
                      Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            disabled={isAuthBusy}
            className="h-9 px-3.5 rounded-full bg-white hover:bg-zinc-100 text-zinc-950 font-bold text-xs flex items-center gap-2 shadow transition-all disabled:opacity-60 cursor-pointer"
          >
            {isAuthBusy ? (
              <span className="inline-block w-3.5 h-3.5 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
            ) : (
              <span className="material-symbols-outlined text-[16px]">
                login
              </span>
            )}
            <span className="hidden sm:inline">
              {isAuthBusy ? "Signing in..." : "Sign in"}
            </span>
          </button>
        )}
      </div>
    </header>
  );
};

export default StudioHeader;
