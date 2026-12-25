# Nsangiza Hub

Nsangiza Hub is a full-stack mental-health and business-advisory platform for Rwanda. It connects members with verified psychologists, counsellors, and business advisors across all 30 districts, and supports private appointments, secure consultation messaging/threads, guided check-ins, dual-side payment confirmation, seminars, a learning library, and a public directory.

The repository is an npm-workspaces monorepo with two workspaces:

- `client/` — React 19 + Vite 8 + Tailwind CSS v4 SPA (PWA, SEO, and public + workspace UI).
- `server/` — Express 4 + MongoDB/Mongoose + JWT auth + WebSocket realtime + Cloudinary uploads + SEO/SSR meta injection.

## Quick start

Prerequisites: Node.js 20+, npm 10+, and a MongoDB connection string (local MongoDB or MongoDB Atlas). Cloudinary is optional for local development.

```bash
npm install
cp server/.env.example server/.env   # edit MONGODB_URI, secrets, seed credentials
cp client/.env.example client/.env   # optional; defaults work for local dev
npm run seed                         # seed content + accounts
npm run dev                          # client on :3000, API on :5000
```

Open `http://localhost:3000`. Vite proxies `/api` and `/ws` to `http://localhost:5000` and `ws://localhost:5000`.

### Production build

```bash
npm run build        # builds client/dist then server/dist
npm run start        # Express serves /api, /ws, client/dist, /sitemap.xml, /robots.txt
```

Set `NODE_ENV=production`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (both 32+ chars), `MONGODB_URI`, `SITE_URL`, and `CLIENT_ORIGINS` in the server environment. See `server/.env.example` for every option.

## Environment variables

### Server (`server/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `5000`). |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Signing secrets for access (15m) and refresh (httpOnly cookie) tokens. Required and 32+ chars in production. |
| `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_DAYS` | Token lifetimes. |
| `COOKIE_SAMESITE`, `COOKIE_SECURE` | Refresh cookie attributes. |
| `SITE_URL` | Canonical public origin used for SEO, OG URLs, sitemap, and robots (default `https://www.nsangizahub.rw`). |
| `CLIENT_ORIGINS` | Comma-separated CORS allowlist. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | Server-side Cloudinary uploads. Without them, uploads return a validated data URL fallback. |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Optional call-token issuance; without them call tokens return peer preview metadata. |
| `SERVE_CLIENT`, `CLIENT_DIST` | Serve built SPA from `client/dist` (defaults `true`, `../client/dist`). |
| `SUPER_ADMIN_SETUP_KEY` | Optional gate for Super Admin self-registration. If set, the Super Admin register form requires this exact key. If empty, registration is only allowed while no Super Admin exists. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credentials for the seeded Super Admin (password must be 8+ chars). |
| `SEED_DEMO_PASSWORD` | Optional password for QA demo accounts (`member@`, `counsellor@`, `admin@nsangizahub.demo`). Leave empty in production. |

### Client (`client/.env`)

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base URL (default `/api`). |
| `VITE_SITE_URL` | Canonical public origin used for client-side meta tags (default `https://www.nsangizahub.rw`). |
| `VITE_DEV_API_TARGET`, `VITE_DEV_WS_TARGET` | Optional Vite dev proxy overrides (defaults `http://localhost:5000`, `ws://localhost:5000`). |

## Authentication and roles

- `USER` (member): public sign-in/register form; books appointments, completes check-ins, messages professionals, confirms payments, saves resources, registers for seminars.
- `PROFESSIONAL`: same public sign-in/register form; manages onboarding, verification, availability, clients, earnings, and consultation threads.
- `SUPER_ADMIN`: the **only** role that can access the administrative console and admin APIs. Super Admin accounts cannot sign in through the standard form (server returns `403 USE_ADMIN_SIGN_IN`). They sign in through the footer **Admin** entry (`POST /api/auth/superadmin/login`), or bootstrap/register via `POST /api/auth/superadmin/register`.
- Other role labels (`ADMIN`, `MODERATOR`, `SUPERVISOR`) remain in the data model and user-role dropdown for compatibility, but render the member workspace and have no admin-console capabilities.

### Creating the first Super Admin

Either run the seed with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set (recommended), or open the footer **Admin** entry → **Register**:

- If `SUPER_ADMIN_SETUP_KEY` is configured, enter that key.
- If it is empty and no Super Admin exists yet, registration succeeds without a key.
- Once a Super Admin exists and no setup key is configured, Super Admin registration is closed.

### Privacy model

Admins never receive private consultation threads, private messages, or personal check-ins. Threads are visible only to the member and the assigned professional owner, enforced by the server. The admin dashboard only loads public content, professional profiles, managed user summaries, payments, appointments, audit logs, and check-in question templates.

## Seed data

`npm run seed` seeds content collections only when they are empty (site content, professionals, resources, books, seminars, emergency contacts, privacy/terms sections, check-in questions, appointments, payments, messages, check-ins, audit logs) and upserts accounts:

- Super Admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` when `ADMIN_PASSWORD` is set.
- QA demo accounts only when `SEED_DEMO_PASSWORD` is set:
  - `member@nsangizahub.demo` (`USER`)
  - `counsellor@nsangizahub.demo` (`PROFESSIONAL`, linked to `prof-1`)
  - `admin@nsangizahub.demo` (`SUPER_ADMIN`)

## Architecture

### Client (`client/src`)

- `models/nsangizaModels.ts` — domain types and shared default/initial data used for display and type safety.
- `services/apiClient.ts` — typed API client: in-memory access token, single-flight refresh via httpOnly cookie, automatic 401 retry, all endpoints (auth, superadmin auth, bootstrap, dashboard, appointments, messages, payments, check-ins, uploads, admin).
- `services/realtimeChat.ts` — authenticated WebSocket connection for live consultation broadcast/receive; sending is REST-based with optimistic UI + echo dedupe.
- `services/routes.ts`, `services/shareLinks.ts` — clean path routing (`/about`, `/directory`, ...) and canonical/OG/Twitter meta updates for `SITE_URL`.
- `services/cloudinary.ts` — client-side image compression + server upload (`POST /api/uploads/image`) with data-URL fallback.
- `viewmodels/useNsangizaViewModel.ts` — single React view-model wiring bootstrap/dashboard data, auth, navigation/history, chat, payments, and every admin mutation to the API.
- `viewmodels/filters.ts` — pure role/access/transition/registration helpers, including `canRoleAccessPlatformArea` (admin areas are `SUPER_ADMIN` only).
- `views/` — public pages, workspace shell, dashboard panels, `AuthModal` (standard + `superadmin` variants), and SEO-aware shell.
- `public/` — `og-image.jpg` (1200×630), `manifest.webmanifest`, `sw.js`, `robots.txt`, `sitemap.xml`.

### Server (`server/src`)

- `index.ts` / `app.ts` — HTTP server, middleware (helmet, CORS, compression, cookies, rate limiting, Mongo sanitization), route mounting, API 404/error handling, SEO-wrapped SPA fallback, `/sitemap.xml`, `/robots.txt`.
- `ws/realtime.ts` — `/ws/chat` WebSocket upgrade with access-token verification; broadcasts `message:new`, appointment updates, etc.
- `routes/auth.routes.ts` — register/login for standard roles, dedicated `/superadmin/login` and `/superadmin/register`, refresh rotation, logout, `/me`.
- `routes/admin.routes.ts` — all routes gated by `requireAuth + requireRole('SUPER_ADMIN')`: site content, resources, books, seminars, emergency/legal content, check-in questions, managed users, professionals, payments, audit logs.
- `routes/me.routes.ts` — role-aware dashboard: `SUPER_ADMIN` gets admin datasets; professionals get owned appointments/payments/threads; members get their private data only.
- `routes/professionals.routes.ts` — public directory listing, professional onboarding/settings, availability, verification review (`SUPER_ADMIN` only for review).
- `routes/consultation.routes.ts`, `payments.routes.ts`, `checkins.routes.ts` — private threads/messages, dual-side payment confirmation, check-ins. Admin flags are `SUPER_ADMIN` only.
- `routes/uploads.routes.ts` — multer memory upload (5 MB, image MIME allowlist) to Cloudinary or data-URL fallback.
- `seo.ts` — per-path and per-entity meta injection for `/`, `/about`, `/services`, `/directory`, `/resources`, `/privacy`, `/terms`, shared `?resource=`, `?seminar=`, `?book=`, `?pro=` links, plus dynamic sitemap from MongoDB.
- `models/` — Mongoose schemas using string `id` unique keys (`_id` stripped in responses): `User`, `Professional`, `Appointment`, `Clinical` (check-ins, questions, messages, payments), `Content`, `RefreshSession`.
- `seed.ts` + `seed/defaults.ts` — idempotent seeding.

## API overview

All routes are prefixed with `/api`.

- Auth: `POST /auth/register`, `POST /auth/login`, `POST /auth/superadmin/login`, `POST /auth/superadmin/register`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`.
- Public: `GET /bootstrap`, `POST /newsletter`, `GET /professionals`, `GET /professionals/:id`, `GET /health`.
- Member/professional: `GET /me/dashboard`, `PATCH /me/profile`, `POST /location/consent`, `POST /saved-resources/:resourceId`, `POST /seminars/:seminarId/registration`, `POST /professionals/onboarding`, `PATCH /professionals/me/settings`, `POST /professionals/me/available-now`, `POST /appointments`, `PATCH /appointments/:id/status`, `PATCH /appointments/:id/call-live`, `POST /calls/token`, `GET /messages?appointmentId=...`, `POST /messages`, `PATCH /payments/:id/confirm`, `GET /checkins`, `GET /checkins/questions`, `POST /checkins`, `DELETE /checkins/:id`, `POST /uploads/image`.
- Super Admin: `GET/POST/PUT/DELETE /admin/users...`, `GET/POST/PUT/DELETE /admin/professionals...`, `PATCH /admin/verifications/:profId`, `PUT /admin/site-content`, `POST /admin/site-content/reset`, CRUD for resources/books/seminars/staff/emergency-contacts/legal-sections/check-in-questions/payments, `DELETE /admin/audit-logs/:id`, `DELETE /admin/audit-logs`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run client and server concurrently. |
| `npm run dev:client` / `npm run dev:server` | Run one workspace. |
| `npm run build` | Build `client/dist` and `server/dist`. |
| `npm run start` | Start the built server. |
| `npm run seed` | Seed MongoDB. |
| `npm run lint` | TypeScript checks for both workspaces. |
| `npm run test` | Client unit tests (`node:test` via `tsx`). |
