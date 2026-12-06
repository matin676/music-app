import { create } from "zustand";
import { devtools } from "zustand/middleware";

const initialState = {
  isAuthModalOpen: false,
  pendingAction: null,
  pendingPlaylistSong: null,
  isShortcutsOpen: false,
  isCommandPaletteOpen: false,
  isSessionDeckOpen: true,
  activeSessionTab: "queue", // "queue" | "lyrics"
};

export const useUIStore = create(
  devtools(
    (set, get) => ({
      ...initialState,

      openAuthModal: (actionOrLegacyView = null, maybePendingAction = null) => {
        const pendingAction =
          typeof actionOrLegacyView === "string"
            ? maybePendingAction
            : actionOrLegacyView;
        set({
          isAuthModalOpen: true,
          pendingAction,
        });
      },

      closeAuthModal: (clearPending = true) =>
        set({
          isAuthModalOpen: false,
          ...(clearPending ? { pendingAction: null } : {}),
        }),

      consumePendingAction: () => {
        const pending = get().pendingAction;
        set({ pendingAction: null });
        return pending;
      },

      openPlaylistPicker: (song) => set({ pendingPlaylistSong: song || null }),
      closePlaylistPicker: () => set({ pendingPlaylistSong: null }),

      setShortcutsOpen: (open) => set({ isShortcutsOpen: Boolean(open) }),
      toggleShortcuts: () =>
        set((state) => ({ isShortcutsOpen: !state.isShortcutsOpen })),

      setCommandPaletteOpen: (open) =>
        set({ isCommandPaletteOpen: Boolean(open) }),
      toggleCommandPalette: () =>
        set((state) => ({ isCommandPaletteOpen: !state.isCommandPaletteOpen })),

      setSessionDeckOpen: (open) => set({ isSessionDeckOpen: Boolean(open) }),
      toggleSessionDeck: () =>
        set((state) => ({ isSessionDeckOpen: !state.isSessionDeckOpen })),
      setActiveSessionTab: (tab) =>
        set({ activeSessionTab: tab === "lyrics" ? "lyrics" : "queue" }),

      reset: () => set(initialState),
    }),
    { name: "UIStore" },
  ),
);

export default useUIStore;
