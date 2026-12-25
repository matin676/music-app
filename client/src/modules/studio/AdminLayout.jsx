import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import { PILL_SPRING, TAP_SPRING } from "@/utils/motion";
import useUserStore from "@/stores/useUserStore";

const navItems = [
  { path: "/admin", icon: "dashboard", label: "Dashboard", exact: true },
  { path: "/admin/songs", icon: "music_note", label: "Songs" },
  { path: "/admin/artists", icon: "mic", label: "Artists" },
  { path: "/admin/albums", icon: "album", label: "Albums" },
  { path: "/admin/promotions", icon: "campaign", label: "Promotions" },
  { path: "/admin/users", icon: "group", label: "Users" },
];

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useUserStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Auto-close sidebar on mobile
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="flex h-screen w-full bg-black text-white overflow-hidden text-sm md:text-base">
      {/* --- DESKTOP SIDEBAR --- */}
      <motion.aside
        initial={false}
        animate={{
          width: isMobile ? "0px" : isSidebarOpen ? "248px" : "80px",
          padding: isMobile ? "0px" : "1.25rem 0.875rem",
        }}
        className="hidden md:flex flex-col bg-surface-low border-r border-white/8 z-20 shrink-0 overflow-y-auto custom-scrollbar"
      >
        {/* Header */}
        <div
          className={`flex items-center ${isSidebarOpen ? "justify-between px-2" : "justify-center"} mb-7`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="w-9 h-9 rounded-full bg-teal-500 text-black flex items-center justify-center shrink-0 shadow-[0_0_22px_rgba(20,184,166,0.34)]">
              <span className="material-symbols-outlined filled text-[20px]">
                graphic_eq
              </span>
            </span>
            <AnimatePresence>
              {isSidebarOpen && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="flex flex-col overflow-hidden"
                >
                  <span className="font-display font-extrabold text-base text-white whitespace-nowrap leading-tight">
                    Studio
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-teal-400">
                    Admin Console
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            className="text-zinc-400 hover:text-white hover:bg-white/8 p-1.5 rounded-lg transition-colors shrink-0 flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isSidebarOpen ? "menu_open" : "menu"}
            </span>
          </button>
        </div>

        {/* Quick Action */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          transition={TAP_SPRING}
          onClick={() => navigate("/admin/songs/upload")}
          className={`flex items-center justify-center gap-2.5 bg-teal-500 hover:bg-teal-400 text-black font-bold rounded-full shadow-[0_6px_22px_rgba(20,184,166,0.28)] transition-colors mb-6 cursor-pointer ${
            isSidebarOpen ? "py-2.5 px-4 text-sm" : "p-2.5 w-11 h-11 mx-auto"
          }`}
          title="Upload Song"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <AnimatePresence>
            {isSidebarOpen && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="whitespace-nowrap overflow-hidden"
              >
                Upload Song
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Navigation */}
        <nav aria-label="Admin sections" className="flex flex-col gap-1.5 flex-1">
          {navItems.map((item) => {
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-3.5 rounded-full font-semibold text-sm transition-colors group overflow-hidden ${
                  isActive
                    ? "text-black"
                    : "text-zinc-400 hover:text-white hover:bg-surface-card"
                } ${isSidebarOpen ? "py-2.5 px-4" : "p-2.5 w-11 h-11 justify-center mx-auto"}`}
                title={item.label}
              >
                {isActive && (
                  <motion.div
                    layoutId="adminSidebarNavPill"
                    className="absolute inset-0 rounded-full bg-teal-500"
                    transition={PILL_SPRING}
                  />
                )}
                <span
                  className={`material-symbols-outlined text-[20px] shrink-0 relative z-10 transition-colors ${
                    isActive
                      ? "text-black filled"
                      : "text-zinc-400 group-hover:text-white"
                  }`}
                >
                  {item.icon}
                </span>
                <AnimatePresence>
                  {isSidebarOpen && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      className="whitespace-nowrap relative z-10"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </NavLink>
            );
          })}
        </nav>

        {/* User + Back to App */}
        <div className="mt-6 pt-4 border-t border-white/6 space-y-2.5">
          {isSidebarOpen && user && (
            <div className="flex items-center gap-2.5 px-2 py-1.5">
              <img
                src={user.imageURL || user.photoURL || "/logo192.png"}
                alt={user.name || "Admin"}
                className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {user.name || "Admin"}
                </p>
                <p className="text-[10px] font-mono text-zinc-500 truncate">
                  {user.email || "Studio Access"}
                </p>
              </div>
            </div>
          )}

          <NavLink
            to="/"
            className={`flex items-center gap-3 py-2.5 rounded-xl font-semibold text-sm transition-all bg-white/5 hover:bg-white/10 text-zinc-200 hover:text-white border border-white/8 overflow-hidden ${
              isSidebarOpen ? "px-3.5" : "w-11 h-11 justify-center mx-auto"
            }`}
            title="Back to Player"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0 text-teal-400">
              arrow_back
            </span>
            <AnimatePresence>
              {isSidebarOpen && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="whitespace-nowrap"
                >
                  Back to Player
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        </div>
      </motion.aside>

      {/* --- MOBILE BOTTOM NAV --- */}
      <nav
        aria-label="Mobile admin navigation"
        className="md:hidden fixed bottom-2.5 left-3 right-3 h-15 bg-surface-low/95 backdrop-blur-2xl border border-white/10 rounded-full z-50 flex items-center justify-between gap-1 px-2 overflow-x-auto no-scrollbar shadow-[0_12px_40px_rgba(0,0,0,0.9)]"
      >
        {navItems.map((item) => {
          const isActive = item.exact
            ? location.pathname === item.path
            : location.pathname.startsWith(item.path);

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center min-w-[54px] flex-1 h-11 rounded-full relative shrink-0"
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  isActive ? "text-teal-400 filled" : "text-zinc-400"
                }`}
              >
                {item.icon}
              </span>
              <span
                className={`text-[10px] mt-0.5 font-semibold ${
                  isActive ? "text-teal-300" : "text-zinc-500"
                }`}
              >
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>

      {/* --- MOBILE TOP HEADER --- */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-black/92 backdrop-blur-2xl z-40 flex items-center justify-between px-4 border-b border-white/8">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-teal-500 text-black flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined filled text-[18px]">
              graphic_eq
            </span>
          </span>
          <span className="font-display font-extrabold text-sm text-white whitespace-nowrap">
            Studio Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/admin/songs/upload")}
            aria-label="Upload new song"
            className="h-9 px-3.5 rounded-full bg-teal-500 text-black font-bold text-xs flex items-center gap-1 shadow-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">add</span>
            <span>Upload</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Back to Player"
            className="w-9 h-9 rounded-full bg-surface-card border border-white/8 text-zinc-200 flex items-center justify-center hover:bg-surface-high cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">home</span>
          </button>
        </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 min-w-0 w-full h-full overflow-y-auto overflow-x-hidden custom-scrollbar bg-black pt-20 pb-24 px-4 sm:px-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
