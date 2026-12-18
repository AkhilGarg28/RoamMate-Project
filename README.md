# RoamMate

RoamMate is a full-stack web app for finding travel companions. Users can
discover trips other travellers have posted, request to join them, create
their own trips with an interactive map, and chat in real time with their
trip group to coordinate plans.

## Features

- **Accounts** — sign up / log in with JWT authentication and bcrypt-hashed passwords
- **Discover trips** — browse upcoming trips with search, filters, and an interactive Leaflet map
- **Create trips** — title, destination picked by dropping a map pin (with place search and geolocation), date, budget, group size, description, and photo upload
- **Join requests** — request to join a trip; hosts accept or reject, with in-app notifications
- **Real-time trip chat** — Socket.io group chat per trip, with message history stored in MongoDB
- **Profiles** — bio, travel preferences, interests, photo gallery, followers/following
- **Trip archiving** — a daily job archives trips whose date has passed (they are kept, not deleted, so hosts retain their history; archived trips no longer appear in Discover)

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 19, Vite, React Router, Leaflet / React-Leaflet, Framer Motion, vanilla CSS |
| Backend  | Node.js, Express 5, Socket.io, JWT, bcrypt, Multer (uploads), node-cron |
| Database | MongoDB with Mongoose (User, Trip, Message, Notification models) |
| Tests    | Vitest + Testing Library (frontend) |

## Local setup

Prerequisites: Node.js 18+ and MongoDB running locally (or a MongoDB Atlas URI).

```bash
# 1. Install dependencies (frontend + backend)
npm run install-all

# 2. Configure environment
cp backend/.env.example backend/.env        # then edit values
cp frontend/.env.example frontend/.env      # optional; defaults suit local dev

# 3. Run both servers (backend :5000, frontend :5173)
npm run dev
```

Then open <http://localhost:5173>.

### Environment variables

**Backend (`backend/.env`)**

| Variable     | Required | Description |
|--------------|----------|-------------|
| `NODE_ENV`   | No | `development` locally, `production` when deployed |
| `PORT`       | No | API port (default `5000`) |
| `MONGO_URI`  | Yes in production | MongoDB connection string (default `mongodb://localhost:27017/roammate`) |
| `JWT_SECRET` | **Yes in production** | Long random string used to sign JWTs. The server refuses to start in production without it. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CLIENT_URL` | Yes in production | Allowed frontend origin(s) for CORS, comma-separated (default `http://localhost:5173`) |
| `GOOGLE_CLIENT_ID` | No | OAuth client ID enabling "Sign in with Google" (see below). Without it, the endpoint returns 503 and the button is hidden |

**Frontend (`frontend/.env`)** — Vite variables are baked in at build time,
so rebuild/redeploy after changing them.

| Variable          | Required | Description |
|-------------------|----------|-------------|
| `VITE_API_URL`    | Yes in production | Backend base URL, e.g. `https://api.yourdomain.com` (default `http://localhost:5000`) |
| `VITE_SOCKET_URL` | No | Only if Socket.io runs on a different origin than the API |
| `VITE_GOOGLE_CLIENT_ID` | No | Same OAuth client ID as backend `GOOGLE_CLIENT_ID`; shows the Google button |

Never commit real `.env` files — they are gitignored; only the
`.env.example` templates are tracked.

### Sign in with Google (optional)

RoamMate supports Google sign-in via Google Identity Services: the frontend
gets an ID token from Google and the backend verifies it
(`POST /api/auth/google`). No client secret is needed. To enable it:

1. In [Google Cloud Console](https://console.cloud.google.com/), create or
   select a project, then go to **APIs & Services → OAuth consent screen**
   and configure it (External, app name, your email).
2. Go to **APIs & Services → Credentials → Create credentials → OAuth
   client ID**, choose **Web application**.
3. Under **Authorized JavaScript origins**, add every origin the site is
   served from, e.g. `http://localhost:5173` (Vite dev),
   `http://localhost:5000` (single-service), and your production URL
   (`https://your-app.onrender.com`). No redirect URI is needed for this
   flow.
4. Copy the **Client ID** and set it in both places (same value):
   `GOOGLE_CLIENT_ID` in `backend/.env` and `VITE_GOOGLE_CLIENT_ID` in
   `frontend/.env`, then restart/rebuild. On Render, set both environment
   variables (the `VITE_` one is read at build time, so redeploy after
   changing it).

Google users get a RoamMate account automatically on first sign-in; if the
Google email matches an existing email/password account, the two are linked
and either method works afterwards.

## Scripts

Root:

- `npm run install-all` — install frontend and backend dependencies
- `npm run dev` — run backend and frontend together
- `npm run dev:backend` / `npm run dev:frontend` — run one side only

Backend (`cd backend`): `npm start` (production), `npm run dev` (watch mode)

Frontend (`cd frontend`): `npm run dev`, `npm run build`, `npm run preview`,
`npm run lint`, `npm test` (Vitest)

## API overview

- `GET /api/health` — health check (status, uptime, database connection)
- `POST /api/auth/signup`, `POST /api/auth/login`,
  `POST /api/auth/google` (Google ID token in `{ credential }`)
- `GET /api/trips` — active upcoming trips (`?lat=&lng=&radius=` geo filter, `?includeArchived=true` to include archived)
- `POST /api/trips` — create a trip (auth)
- `POST /api/trips/:id/request` — request to join (auth)
- `POST /api/trips/:id/respond` — host accepts/rejects a request (auth)
- `GET /api/trips/:id/chat` — chat history for host/accepted members (auth)
- `DELETE /api/trips/:id` — host deletes a trip (auth)
- `GET/PUT /api/users/profile`, `POST /api/users/upload`, user search/follow
- `GET /api/notifications` and related actions (auth)
- Socket.io events: `register_user`, `join_trip_chat`, `send_message` → `receive_message`

## Deployment notes

1. **Database** — create a MongoDB Atlas cluster, allow your backend host's
   IPs, and set `MONGO_URI` to the Atlas connection string.
2. **Backend** — deploy `backend/` to any Node host (Render, Railway, Fly.io,
   a VPS, …). Set `NODE_ENV=production`, a strong `JWT_SECRET`, `MONGO_URI`,
   and `CLIENT_URL` to your frontend's exact origin. Start command:
   `npm start`. The host should use `GET /api/health` as the health check.
   Note: uploaded images are stored on local disk (`backend/uploads/`), which
   is ephemeral on most PaaS hosts — move uploads to object storage
   (S3/Cloudinary) before relying on them in production. Socket.io and the
   in-memory auth rate limiter assume a single backend instance; scaling out
   needs a Redis adapter/shared store.
3. **Frontend** — build with `VITE_API_URL` set to the deployed backend URL
   (`cd frontend && npm run build`) and host `frontend/dist/` on any static
   host (Vercel, Netlify, Cloudflare Pages, …). Configure SPA fallback
   rewrites to `index.html` so client-side routes work on refresh.
4. Serve both over HTTPS; the backend sends HSTS and other security headers
   in production, and CORS only allows the origins in `CLIENT_URL`.

## Project structure

```
RoamMate-Project/
├── backend/
│   ├── cron/          # daily trip-archiving job
│   ├── models/        # Mongoose models (User, Trip, Message, Notification)
│   ├── routes/        # auth, trips, users, notifications
│   └── server.js      # Express + Socket.io entry point
├── frontend/
│   └── src/
│       ├── components/  # map, search, chat, layout, filters
│       ├── pages/       # Landing, Auth, Discover, CreateTrip, Messenger, profiles
│       ├── services/    # geocoding
│       └── config.js    # API/socket URLs from Vite env vars
└── package.json       # convenience scripts for running both sides
```
