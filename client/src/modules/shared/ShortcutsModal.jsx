import { motion, AnimatePresence } from "framer-motion";
import { MODAL_OVERLAY_VARIANTS, MODAL_CARD_VARIANTS } from "@/utils/motion";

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
          className="fixed inset-0 z-600 bg-black/82 backdrop-blur-xl flex items-center justify-center p-4"
          variants={MODAL_OVERLAY_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-modal-title"
        >
          <motion.div
            className="w-full max-w-md rounded-[28px] bg-surface-low border border-white/12 p-6 shadow-2xl"
            variants={MODAL_CARD_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-teal-500/15 border border-teal-500/25 flex items-center justify-center">
                  <span className="material-symbols-outlined text-teal-400 text-[18px]">
                    keyboard
                  </span>
                </div>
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
                className="w-9 h-9 rounded-full bg-surface-card hover:bg-surface-high border border-white/8 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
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
                        className="px-2.5 py-0.5 rounded-full bg-surface-card border border-white/12 font-mono text-xs text-teal-300 font-semibold"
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
