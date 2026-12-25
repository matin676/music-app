import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MODAL_OVERLAY_VARIANTS, MODAL_CARD_VARIANTS } from "@/utils/motion";

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message = "This action cannot be undone.",
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  variant = "danger",
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const confirmColor =
    variant === "danger"
      ? "bg-red-500 hover:bg-red-400 text-white font-bold"
      : "bg-teal-500 hover:bg-teal-400 text-black font-bold";

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-9999 flex items-center justify-center"
          variants={MODAL_OVERLAY_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          <div
            className="absolute inset-0 bg-black/82 backdrop-blur-xl"
            onClick={onClose}
          />

          <motion.div
            className="relative z-10 w-full max-w-sm mx-4 rounded-[28px] bg-surface-low border border-white/12 shadow-2xl overflow-hidden"
            variants={MODAL_CARD_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <div className="flex justify-center pt-6">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center border ${
                  variant === "danger"
                    ? "bg-red-500/15 border-red-500/25 text-red-400"
                    : "bg-teal-500/15 border-teal-500/25 text-teal-400"
                }`}
              >
                <span className="material-symbols-outlined text-3xl">
                  {variant === "danger" ? "delete_forever" : "warning"}
                </span>
              </div>
            </div>

            <div className="px-6 pt-4 pb-2 text-center">
              <h3 className="font-display text-lg font-bold text-white mb-1">
                {title}
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{message}</p>
            </div>

            <div className="flex gap-3 p-5 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-full text-sm font-semibold text-zinc-300 bg-surface-card hover:bg-surface-high border border-white/10 transition-colors cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`flex-1 px-4 py-2.5 rounded-full text-sm ${confirmColor} transition-colors cursor-pointer`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
