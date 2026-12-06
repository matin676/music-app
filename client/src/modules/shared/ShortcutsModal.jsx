import { motion, AnimatePresence } from "framer-motion";

const SHORTCUTS = [
  { keys: ["⌘K", "/"], label: "Open instant Command Search" },
  { keys: ["Space"], label: "Play / Pause active track" },
  { keys: ["←", "→"], label: "Seek backward / forward 10s" },
  { keys: ["↑", "↓"], label: "Increase / decrease volume" },
  { keys: ["N"], label: "Skip to next track" },
  { keys: ["P"], label: "Previous track (or restart)" },
  { keys: ["M"], label: "Mute / unmute audio" },
  { keys: ["Q"], label: "Toggle Live Session Deck / Queue" },
  { keys: ["?"], label: "Toggle keyboard shortcuts" },
];

const ShortcutsModal = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[600] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-modal-title"
        >
          <motion.div
            className="w-full max-w-md rounded-3xl bg-[#15151e] border border-white/12 p-6 shadow-2xl"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-amber-400">
                  keyboard
                </span>
                <h2
                  id="shortcuts-modal-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Studio Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shortcuts dialog"
                className="w-8 h-8 rounded-full bg-white/6 hover:bg-white/12 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            </div>

            <div className="space-y-2.5">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between py-1.5 text-sm"
                >
                  <span className="text-zinc-300">{item.label}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.keys.map((k) => (
                      <kbd
                        key={k}
                        className="px-2 py-0.5 rounded-md bg-white/8 border border-white/15 font-mono text-xs text-amber-300 font-semibold"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ShortcutsModal;
