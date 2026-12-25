import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import useUIStore from "@/stores/useUIStore";
import { prefetchRoute } from "@/app/routes";
import { PILL_SPRING } from "@/utils/motion";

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
      className="md:hidden fixed bottom-2.5 left-3 right-3 z-40 rounded-full border border-white/10 backdrop-blur-2xl bg-surface-low/95 shadow-[0_12px_40px_rgba(0,0,0,0.9)]"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around h-15 px-2">
        {tabs.map((tab) => {
          if (tab.action === "search") {
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="flex flex-col items-center justify-center gap-0.5 w-16 py-1 text-zinc-400 active:text-teal-300"
                aria-label="Open command search"
              >
                <div className="flex items-center justify-center w-12 h-8 rounded-full">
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
              className="relative flex flex-col items-center justify-center gap-0.5 w-16 py-1"
              aria-label={tab.label}
            >
              <div
                className={`relative flex items-center justify-center w-12 h-8 rounded-full transition-colors ${
                  isActive ? "text-black" : "text-zinc-400"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="mobileNavPill"
                    className="absolute inset-0 rounded-full bg-teal-500"
                    transition={PILL_SPRING}
                  />
                )}
                <span
                  className={`material-symbols-outlined text-[20px] relative z-10 ${
                    isActive ? "filled" : ""
                  }`}
                >
                  {tab.icon}
                </span>
              </div>
              <span
                className={`text-[10.5px] font-semibold tracking-wide ${
                  isActive ? "text-teal-400" : "text-zinc-500"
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
