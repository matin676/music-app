/**
 * Apna Player - Shared Liquid & Material 3 Expressive Motion Primitives
 *
 * GPU-composited (transform, opacity, clip-path) transitions with spring physics.
 * Automatically honors <MotionConfig reducedMotion="user">.
 */

export const LIQUID_EASE = [0.22, 1, 0.36, 1];
export const EMPHASIZED_EASE = [0.16, 1, 0.3, 1];

export const EXPRESSIVE_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.9,
};

export const PILL_SPRING = {
  type: "spring",
  stiffness: 520,
  damping: 36,
};

export const TAP_SPRING = {
  type: "spring",
  stiffness: 550,
  damping: 30,
};

export const PAGE_TRANSITION = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: LIQUID_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.18, ease: LIQUID_EASE },
  },
};

export const MODAL_OVERLAY_VARIANTS = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2, ease: LIQUID_EASE } },
  exit: { opacity: 0, transition: { duration: 0.16, ease: LIQUID_EASE } },
};

export const MODAL_CARD_VARIANTS = {
  initial: { opacity: 0, scale: 0.95, y: 14 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: EXPRESSIVE_SPRING,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 10,
    transition: { duration: 0.16, ease: LIQUID_EASE },
  },
};

export const SHEET_DRAWER_VARIANTS = {
  initial: { opacity: 0, y: "100%" },
  animate: {
    opacity: 1,
    y: 0,
    transition: EXPRESSIVE_SPRING,
  },
  exit: {
    opacity: 0,
    y: "100%",
    transition: { duration: 0.22, ease: LIQUID_EASE },
  },
};
