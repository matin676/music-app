/**
 * Query Keys - Single source of truth for TanStack React Query cache keys.
 */
export const queryKeys = {
  discover: {
    all: ["discover"],
    home: () => ["discover", "home"],
  },
  songs: {
    all: ["songs"],
    list: (params = {}) => ["songs", "list", params],
    paginated: (params = {}) => ["songs", "paginated", params],
    infinite: (params = {}) => ["songs", "infinite", params],
    detail: (id) => ["songs", "detail", id],
    trending: (limit) => ["songs", "trending", limit],
    newArrivals: (limit) => ["songs", "newArrivals", limit],
    stats: () => ["songs", "stats"],
  },
  artists: {
    all: ["artists"],
    list: (params = {}) => ["artists", "list", params],
    detail: (id) => ["artists", "detail", id],
  },
  albums: {
    all: ["albums"],
    list: (params = {}) => ["albums", "list", params],
    detail: (id) => ["albums", "detail", id],
  },
  playlists: {
    all: ["playlists"],
    list: () => ["playlists", "list"],
    detail: (id) => ["playlists", "detail", id],
    share: (shareId) => ["playlists", "share", shareId],
    public: (params = {}) => ["playlists", "public", params],
  },
  users: {
    all: ["users"],
    list: () => ["users", "list"],
    detail: (id) => ["users", "detail", id],
    history: (id, limit = 50) => ["users", "history", id, limit],
  },
  recommendations: {
    all: ["recommendations"],
    personalized: (limit = 20) => ["recommendations", "personalized", limit],
    similar: (songId, limit = 10) => [
      "recommendations",
      "similar",
      songId,
      limit,
    ],
  },
  admin: {
    all: ["admin"],
    stats: (range = "7d") => ["admin", "stats", range],
  },
};
