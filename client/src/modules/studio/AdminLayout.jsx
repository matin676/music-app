import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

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
    <div className="flex h-screen w-full bg-[#09090d] text-white overflow-hidden text-sm md:text-base">
      {/* --- DESKTOP SIDEBAR --- */}
      <motion.aside
        initial={false}
        animate={{
          width: isMobile ? "0px" : isSidebarOpen ? "248px" : "80px",
          padding: isMobile ? "0px" : "1.25rem 0.875rem",
        }}
        className="hidden md:flex flex-col bg-[#111118] border-r border-white/[0.07] z-20 shrink-0 overflow-y-auto custom-scrollbar"
      >
        {/* Header */}
        <div
          className={`flex items-center ${isSidebarOpen ? "justify-between px-2" : "justify-center"} mb-7`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="w-9 h-9 rounded-xl bg-amber-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_4px_16px_rgba(245,158,11,0.3)]">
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
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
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
            className="text-zinc-400 hover:text-white hover:bg-white/[0.08] p-1.5 rounded-lg transition-colors shrink-0 flex items-center justify-center"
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
          onClick={() => navigate("/admin/songs/upload")}
          className={`flex items-center justify-center gap-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded-xl shadow-lg shadow-amber-500/20 transition-all mb-6 ${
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
                className={`flex items-center gap-3.5 rounded-xl font-medium text-sm transition-all group overflow-hidden ${
                  isActive
                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold"
                    : "text-zinc-400 hover:text-white hover:bg-white/[0.05] border border-transparent"
                } ${isSidebarOpen ? "py-2.5 px-3.5" : "p-2.5 w-11 h-11 justify-center mx-auto"}`}
                title={item.label}
              >
                <span
                  className={`material-symbols-outlined text-[20px] shrink-0 transition-colors ${
                    isActive
                      ? "text-amber-400 filled"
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
                      className="whitespace-nowrap"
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
        <div className="mt-6 pt-4 border-t border-white/[0.06] space-y-2.5">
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
            className={`flex items-center gap-3 py-2.5 rounded-xl font-semibold text-sm transition-all bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 hover:text-white border border-white/[0.08] overflow-hidden ${
              isSidebarOpen ? "px-3.5" : "w-11 h-11 justify-center mx-auto"
            }`}
            title="Back to Player"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0 text-amber-400">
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
        className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#111118]/95 backdrop-blur-xl border-t border-white/[0.08] z-50 flex items-center justify-between gap-1 px-2 overflow-x-auto no-scrollbar pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.5)]"
      >
        {navItems.map((item) => {
          const isActive = item.exact
            ? location.pathname === item.path
            : location.pathname.startsWith(item.path);

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center min-w-[58px] flex-1 h-12 rounded-xl relative shrink-0"
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  isActive ? "text-amber-400 filled" : "text-zinc-400"
                }`}
              >
                {item.icon}
              </span>
              <span
                className={`text-[10px] mt-0.5 font-semibold ${
                  isActive ? "text-amber-300" : "text-zinc-500"
                }`}
              >
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>

      {/* --- MOBILE TOP HEADER --- */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#09090d]/92 backdrop-blur-xl z-40 flex items-center justify-between px-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-amber-500 text-zinc-950 flex items-center justify-center shrink-0">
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
            className="h-9 px-3 rounded-full bg-amber-500 text-zinc-950 font-bold text-xs flex items-center gap-1 shadow-md"
          >
            <span className="material-symbols-outlined text-[17px]">add</span>
            <span>Upload</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Back to Player"
            className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.08] text-zinc-200 flex items-center justify-center hover:bg-white/[0.12]"
          >
            <span className="material-symbols-outlined text-[18px]">home</span>
          </button>
        </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 w-full h-full overflow-y-auto custom-scrollbar bg-[#09090d] pt-20 pb-22 px-4 sm:px-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
