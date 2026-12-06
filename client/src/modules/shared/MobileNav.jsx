import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import useUIStore from "@/stores/useUIStore";
import { prefetchRoute } from "@/app/routes";

const MobileNav = () => {
  const location = useLocation();
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);

  const tabs = [
    { to: "/", icon: "graphic_eq", label: "Listen" },
    { to: "/browse", icon: "explore", label: "Explore" },
    { action: "search", icon: "search", label: "Search" },
    { to: "/userprofile?tab=playlists", icon: "library_music", label: "Library" },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/8 backdrop-blur-xl bg-[#0b0b10]/95"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around h-18 px-2">
        {tabs.map((tab) => {
          if (tab.action === "search") {
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="flex flex-col items-center justify-center gap-1 w-16 py-1 text-zinc-400 active:text-amber-300"
                aria-label="Open command search"
              >
                <div className="flex items-center justify-center w-12 h-8 rounded-xl">
                  <span className="material-symbols-outlined text-[21px]">
                    {tab.icon}
                  </span>
                </div>
                <span className="text-[10.5px] font-semibold tracking-wide text-zinc-500">
                  {tab.label}
                </span>
              </button>
            );
          }

          const [path, query] = tab.to.split("?");
          const isActive =
            tab.to === "/"
              ? location.pathname === "/"
              : query
                ? location.pathname === path &&
                  (location.search.includes(query) || !location.search)
                : location.pathname.startsWith(path);

          return (
            <NavLink
              key={tab.label}
              to={tab.to}
              onTouchStart={() => prefetchRoute(tab.to)}
              className="relative flex flex-col items-center justify-center gap-1 w-16 py-1"
              aria-label={tab.label}
            >
              <div
                className={`relative flex items-center justify-center w-12 h-8 rounded-xl transition-colors ${
                  isActive ? "text-amber-300" : "text-zinc-400"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="mobileNavPill"
                    className="absolute inset-0 rounded-xl bg-amber-500/15 border border-amber-500/25"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <span
                  className={`material-symbols-outlined text-[21px] relative z-10 ${
                    isActive ? "filled" : ""
                  }`}
                >
                  {tab.icon}
                </span>
              </div>
              <span
                className={`text-[10.5px] font-semibold tracking-wide ${
                  isActive ? "text-amber-300" : "text-zinc-500"
                }`}
              >
                {tab.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNav;
