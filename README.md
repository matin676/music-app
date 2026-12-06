# Apna Player — Full-Stack MERN Music Streaming App

A full-stack MERN music streaming platform built with a **Studio Obsidian & Warm Amber** design system, persistent cross-route audio playback, **Firebase Google OAuth**, **Cloudinary** adaptive media delivery, and production deployment configurations for **Netlify** (frontend) and **Render** (backend).

## Architecture Overview

```
musicapp/
├── client/                  # React 19 + Vite 7 + Tailwind CSS v4 SPA (Netlify)
│   ├── public/              # PWA icons, _redirects, robots.txt, sitemap.xml
│   └── src/
│       ├── app/             # providers/QueryProvider.jsx, routes.jsx (hover chunk prefetching)
│       ├── config/          # Firebase client SDK & security config
│       ├── constants/       # Genre & mood catalogs
│       ├── hooks/           # TanStack Query hooks (useDiscoverFeed, songs/artists/albums/playlists)
│       ├── modules/
│       │   ├── auth/        # Google OAuth modal, useAuth, useGoogleAuth, ProtectedRoute
│       │   ├── catalog/     # ArtistProfile, AlbumView, SongCard, TrackRow, ArtistLinks
│       │   ├── discover/    # ListenPage, BrowsePage, CommandPalette (⌘K), Search & Mood/Genre mixes
│       │   ├── library/     # UserProfile, EditProfile, PlaylistSongs, OfflineButton, useLibraryActions
│       │   ├── onboarding/  # WelcomeScreen, GenreSelection, ArtistSelection
│       │   ├── playback/    # AudioController, AcousticDock, SessionDeck, QueuePanel, ExpandedPlayer
│       │   ├── shared/      # ShellLayout, StudioHeader, MobileNav, ProgressiveImage, Skeletons
│       │   └── studio/      # AdminDashboard, SongUploadForm, Dashboard tables/editors
│       ├── services/api/    # Domain Axios clients with AES-GCM envelope & AbortController support
│       ├── stores/          # Zustand stores (usePlayerStore, useUserStore, useUIStore)
│       └── utils/           # Cloudinary transforms, validation, offline cache, payload crypto
├── server/                  # Node.js + Express 5 + MongoDB / Mongoose 9 API (Render)
│   ├── config/              # Cloudinary, Firebase Admin, Helmet/CORS/rate-limit security
│   ├── models/              # Song, Artist, Album, Playlist, User, PlayHistory
│   ├── routes/              # REST endpoints (/api/discover, /songs, /artists, /albums, /playlists, /users, /recommendations, /admin, /upload, /health)
│   ├── scripts/             # DB backfill, multi-artist/genre migration, stats reconciliation, security verification
│   └── src/                 # Controllers, atomic Mongoose services, Zod schemas, middlewares, cache
├── netlify.toml             # Netlify build, SPA fallback, COOP header, and asset caching rules
└── render.yaml              # Render Node web service blueprint & /api/health probe
```

## Key Capabilities

- **Authentication:** Standard Web Firebase Google OAuth (`signInWithPopup`) verified on the backend via `firebase-admin` ID token verification (`verifyIdToken`) with race-free session deduplication.
- **Persistent Playback Engine:** Continuous audio playback across route switches, original-order-preserving shuffle, `off`/`all`/`one` repeat modes, live lyrics view, interactive queue management, keyboard shortcuts (`Space`, arrow keys, `M`, `N`, `P`, `Q`, `?`), and synchronized play history / listening metrics.
- **Multi-Artist & Multi-Genre Catalog:** Songs support multiple linked artists and genres, adaptive Cloudinary audio/image delivery (`f_auto,q_auto`), offline playlist caching via Cache API / IndexedDB, shareable playlist links (`/playlist/share/:shareId`), and an Admin studio dashboard.
- **Security & Concurrency:** Strict allowlist CORS with explicit Netlify preview subdomain wildcard matching, Helmet headers, express-rate-limit tiers, Zod request validation, optional AES-256-GCM payload encryption, atomic MongoDB updates for likes/follows/playlists/user syncs, and monotonic client playback sequence guards.

## Local Setup

### 1. Prerequisites

- Node.js 22+ (`>=22.12.0`)
- MongoDB Atlas or local MongoDB instance
- Firebase project with Google Sign-In enabled
- Cloudinary account

### 2. Server (`./server`)

```bash
cd server
npm install
cp .env.example .env
# Fill DB_STRING, ALLOWED_ORIGINS, FIREBASE_*, CLOUDINARY_* in .env
npm run dev
```

Useful backend scripts:

- `npm start` — Run production server (`0.0.0.0:$PORT`, healthcheck at `/api/health`)
- `npm run check` — Syntax-check `app.js`
- `npm run verify:security` — Verify encryption, signing, CORS, and env hardening checks
- `npm run reconcile:db` — Reconcile aggregate counts from stored collections

### 3. Client (`./client`)

```bash
cd client
npm install
cp .env.example .env
# Fill VITE_API_BASE_URL and VITE_FIREBASE_* in .env
npm start
```

Useful frontend scripts:

- `npm run build` — Build production bundle to `client/dist`
- `npm run preview` — Preview production build locally

## Deployment

### Frontend (Netlify)

Configured via [`netlify.toml`](./netlify.toml):

- **Base directory:** `client`
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Automatic build environment (`[build.environment]`):** `NODE_VERSION=22`, `VITE_PAYLOAD_ENCRYPTION_ENABLED=true`, `VITE_PAYLOAD_ENCRYPTION_KEY_ID=v1`, `VITE_REQUEST_SIGNING_ENABLED=true`, and `SECRETS_SCAN_OMIT_KEYS` covering `VITE_FIREBASE_*` and client payload/signing `VITE_*` variables.
- **Headers:** `Cross-Origin-Opener-Policy: same-origin-allow-popups` (required for Firebase Google OAuth popups), immutable asset caching, and non-cached service worker updates.
- **Dashboard / CLI environment variables:** Set `VITE_API_BASE_URL` (your Render URL), `VITE_FIREBASE_*`, `VITE_PAYLOAD_ENCRYPTION_KEY`, and `VITE_REQUEST_SIGNING_SECRET` (matching Render) in Netlify Site Settings (or push your local file once with `netlify env:import client/.env` and override `VITE_API_BASE_URL` to your Render URL). Add your Netlify domain to Firebase Authentication → Settings → Authorized domains.

### Backend (Render)

Configured via [`render.yaml`](./render.yaml):

- **Root directory:** `server`
- **Build command:** `npm ci --omit=dev`
- **Start command:** `npm start`
- **Health check path:** `/api/health`
- **Automatic Blueprint environment:** `NODE_VERSION=22.12.0`, `NODE_ENV=production`, `PORT=4000`, `REQUEST_BODY_LIMIT=512kb`, `REQUIRE_EMAIL_VERIFIED=true`, `PAYLOAD_ENCRYPTION_ENABLED=true`, `PAYLOAD_ENCRYPTION_KEY_ID=v1`, `REQUEST_SIGNING_ENABLED=true`, `REQUEST_SIGNING_WINDOW_SEC=60`.
- **Prompted Blueprint secrets (`sync: false`):** `DB_STRING`, `ALLOWED_ORIGINS` (comma-separated Netlify production & wildcard preview URLs, e.g. `https://your-app.netlify.app,https://*--your-app.netlify.app`), `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT`, `CLOUDINARY_*`, `PAYLOAD_ENCRYPTION_KEY`, and `REQUEST_SIGNING_SECRET`.
