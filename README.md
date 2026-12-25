# Apna Player — Full-Stack MERN Music Streaming App

A full-stack MERN music streaming platform built with a **Pure Dark AMOLED & Material 3 Expressive (Signal Teal)** design system, persistent cross-route audio playback, **Firebase Google OAuth**, **Cloudinary** adaptive media delivery, multi-artist & multi-genre catalog support, and production deployment configurations for **Netlify** (`./client`) and **Render** (`./server`).

> **Repository Scope Note:** Only the web application (`./client`, `./server`) and root deployment/config files are tracked and committed in this repository. The companion `./android` folder is explicitly excluded via [`.gitignore`](./.gitignore) and omitted from git commits/pushes.

## Architecture Overview

```
musicapp/
├── client/                  # React 19 + Vite 7 + Tailwind CSS v4 SPA (Netlify)
│   ├── public/              # PWA icons, _redirects, robots.txt, sitemap.xml
│   └── src/
│       ├── app/             # providers/QueryProvider.jsx, routes.jsx (chunk prefetching)
│       ├── config/          # Firebase web SDK & security config (security.js)
│       ├── constants/       # Genre & mood catalogs
│       ├── hooks/           # TanStack Query hooks (useDiscoverFeed, songs/artists/albums/playlists)
│       ├── modules/
│       │   ├── auth/        # Google OAuth modal, useAuth, useGoogleAuth, ProtectedRoute
│       │   ├── catalog/     # ArtistProfile, AlbumView, SongCard, TrackRow, TrackListHeader, ArtistLinks
│       │   ├── discover/    # ListenPage, BrowsePage, CommandPalette (⌘K), Search & Mood/Genre mixes
│       │   ├── library/     # UserProfile, EditProfile, PlaylistSongs, OfflineButton, useLibraryActions
│       │   ├── onboarding/  # WelcomeScreen, GenreSelection, ArtistSelection
│       │   ├── playback/    # AudioController, AcousticDock, SessionDeck, QueuePanel, ExpandedPlayer
│       │   ├── shared/      # ShellLayout, StudioHeader, MobileNav, ProgressiveImage, SEO, Skeletons
│       │   └── studio/      # AdminDashboard, AdminDataGrid, SongUploadForm, tables & editors
│       ├── services/api/    # Domain Axios clients with AES-GCM envelope & AbortController support
│       ├── stores/          # Zustand stores (usePlayerStore, useUserStore, useUIStore)
│       ├── styles/          # Pure Dark AMOLED CSS tokens (tokens.css) & track-row grid (components.css)
│       └── utils/           # Cloudinary transforms, artworkAmbience, motion, securityCrypto, offline cache
├── server/                  # Node.js + Express 5 + MongoDB / Mongoose 9 API (Render)
│   ├── config/              # Cloudinary, Firebase Admin, Helmet/CORS/rate-limit security
│   ├── models/              # Song, Artist, Album, Playlist, User, PlayHistory
│   ├── routes/              # REST endpoints (/api/discover, /songs, /artists, /albums, /playlists, /users, /recommendations, /admin, /upload, /health)
│   ├── scripts/             # Standalone security verification suite (verifySecurity.js)
│   └── src/                 # Controllers, atomic Mongoose services, Zod schemas, middlewares, cache
├── netlify.toml             # Netlify build, SPA fallback, COOP header, and asset caching rules
└── render.yaml              # Render Node web service blueprint & /api/health probe
```

## Key Capabilities

- **Authentication:** Firebase Google OAuth (`signInWithPopup`) verified on the backend via `firebase-admin` ID token verification (`verifyIdToken`) with revocation checks and race-free user session syncing.
- **Persistent Playback Engine:** Continuous audio playback across route transitions, shuffle and repeat modes (`off`/`all`/`one`), live lyrics, queue management, keyboard shortcuts (`Space`, arrow keys, `M`, `N`, `P`, `Q`, `?`), and DB-backed play history / 30-day monthly listener analytics.
- **Multi-Artist & Multi-Genre Catalog:** Songs support multiple linked artists (`artists[]`) and normalized genres (`genres[]`), adaptive Cloudinary audio/image delivery (`f_auto,q_auto`), offline playlist caching, shareable playlist links (`/playlist/share/:shareId`), single-line aligned track rows, and an Admin Studio (`AdminDataGrid`).
- **Security & Concurrency:** Strict allowlist CORS (supporting Netlify production + preview wildcards), Helmet security headers, tiered `express-rate-limit`, Zod schema validation, NoSQL operator sanitization, flag-controlled AES-256-GCM payload encryption + optional HMAC anti-replay signing, and atomic MongoDB updates (`$addToSet`, `$pull`, `$inc`).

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
# Fill DB_STRING, ALLOWED_ORIGINS, FIREBASE_*, CLOUDINARY_* in server/.env
npm run dev
```

Available backend scripts:

- `npm start` — Run production server (`0.0.0.0:$PORT`, health check at `/api/health`, graceful `SIGTERM`/`SIGINT` shutdown)
- `npm run check` — Syntax-check `app.js`
- `npm run verify:security` — Run AES-256-GCM, NoSQL sanitization, HMAC signing/replay, and SSRF checks
- `npm run audit:ci` — Check production dependencies for high/critical vulnerabilities

### 3. Client (`./client`)

```bash
cd client
npm install
cp .env.example .env
# Fill VITE_API_BASE_URL and VITE_FIREBASE_* in client/.env
npm start
```

Available frontend scripts:

- `npm run build` — Build production bundle to `client/dist`
- `npm run preview` — Preview production build locally
- `npm run audit:ci` — Check production dependencies for high/critical vulnerabilities

## Environment Variables

Templates are maintained in [`client/.env.example`](./client/.env.example) and [`server/.env.example`](./server/.env.example) (never commit real `.env` files or `serviceAccountKey*.json`):

- **Client (`./client`, public `VITE_*` only):** `VITE_API_BASE_URL`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_ID`, `VITE_FIREBASE_APP_ID`, `VITE_PAYLOAD_ENCRYPTION_ENABLED`, `VITE_PAYLOAD_ENCRYPTION_KEY`, `VITE_PAYLOAD_ENCRYPTION_KEY_ID`, `VITE_REQUEST_SIGNING_ENABLED`, `VITE_REQUEST_SIGNING_SECRET`.
- **Server (`./server`):** `PORT`, `NODE_ENV`, `DB_STRING`, `ALLOWED_ORIGINS` (or `CORS_ORIGINS`/`CLIENT_URL`), `PAYLOAD_ENCRYPTION_ENABLED`, `PAYLOAD_ENCRYPTION_KEY`, `PAYLOAD_ENCRYPTION_KEY_ID`, `REQUEST_SIGNING_ENABLED`, `REQUEST_SIGNING_SECRET`, `REQUEST_SIGNING_WINDOW_SEC`, `REQUEST_BODY_LIMIT`, `REQUIRE_EMAIL_VERIFIED`, Firebase Admin credentials (`FIREBASE_*` or `FIREBASE_SERVICE_ACCOUNT`), and Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).

## Deployment

### Frontend (Netlify)

Configured via [`netlify.toml`](./netlify.toml):

- **Base directory:** `client`
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Build defaults (`[build.environment]`):** `NODE_VERSION=22`, `VITE_PAYLOAD_ENCRYPTION_ENABLED=true`, `VITE_PAYLOAD_ENCRYPTION_KEY_ID=v1`, `VITE_REQUEST_SIGNING_ENABLED=true`, and `SECRETS_SCAN_OMIT_KEYS` covering public `VITE_FIREBASE_*` and client payload/signing keys.
- **Headers & Routing:** SPA fallback (`/* -> /index.html 200`), `Cross-Origin-Opener-Policy: same-origin-allow-popups` for Firebase Google OAuth popups, immutable `/assets/*` caching, and un-cached `/sw.js`.
- **Netlify Dashboard Env:** Set `VITE_API_BASE_URL` (your Render API URL), `VITE_FIREBASE_*`, `VITE_PAYLOAD_ENCRYPTION_KEY`, and `VITE_REQUEST_SIGNING_SECRET` (matching Render). Add your Netlify domain under **Firebase Console → Authentication → Settings → Authorized domains**.

### Backend (Render)

Configured via [`render.yaml`](./render.yaml):

- **Root directory:** `server`
- **Build command:** `npm ci --omit=dev`
- **Start command:** `npm start`
- **Health check path:** `/api/health`
- **Blueprint defaults:** `NODE_VERSION=22.12.0`, `NODE_ENV=production`, `PORT=4000`, `REQUEST_BODY_LIMIT=512kb`, `REQUIRE_EMAIL_VERIFIED=true`, `PAYLOAD_ENCRYPTION_ENABLED=true`, `PAYLOAD_ENCRYPTION_KEY_ID=v1`, `REQUEST_SIGNING_ENABLED=true`, `REQUEST_SIGNING_WINDOW_SEC=60`.
- **Prompted Blueprint secrets (`sync: false`):** `DB_STRING`, `ALLOWED_ORIGINS` (e.g. `https://your-app.netlify.app,https://*--your-app.netlify.app`), `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT`, `CLOUDINARY_*`, `PAYLOAD_ENCRYPTION_KEY`, and `REQUEST_SIGNING_SECRET`.
