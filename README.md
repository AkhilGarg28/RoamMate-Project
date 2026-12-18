# RoamMate

RoamMate is a travel-companion finder: discover trips other travellers have
posted, request to join, and once accepted, coordinate with the group in
real-time chat. You can also create your own trips, plan with the AI trip
planner, collect memories and passport stamps, book experiences, and more.

## Stack

- **Frontend:** React 19 + Vite, React Router, Leaflet maps, Socket.io-client
- **Backend:** Node + Express 5, Socket.io, JWT auth, bcrypt
- **Database:** MongoDB (Mongoose)

## Run locally

```bash
# Backend (http://localhost:5000)
cd backend
cp .env.example .env   # fill in values
npm install
npm start

# Frontend (http://localhost:5173)
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Deployment

- **Frontend on Vercel** (root directory `frontend`), with
  `VITE_API_URL` and `VITE_SOCKET_URL` pointing at the backend origin.
  `frontend/vercel.json` handles SPA routing.
- **Backend on Render** via the `render.yaml` blueprint (free Node service).
  Required env vars: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`
  (comma-separated allowed frontend origins). Optional: `GOOGLE_CLIENT_ID`,
  `GEMINI_API_KEY`, `ADMIN_EMAILS`.
- The backend also serves `frontend/dist` when present, so it can run as a
  single service; set `VITE_API_URL=""` and `VITE_SOCKET_URL=""` at build
  time for same-origin mode.

## Sign in with Google

Create a Google Cloud OAuth **Web application** client ID, add the frontend
origin(s) as authorised JavaScript origins, then set the same client ID as
`VITE_GOOGLE_CLIENT_ID` (Vercel, then redeploy) and `GOOGLE_CLIENT_ID`
(Render). The Google button only appears when it is configured. No client
secret is needed for this flow.

## Notes

- Uploaded images are stored on the backend's local disk (`backend/uploads/`),
  which is ephemeral on most PaaS hosts — move to cloud storage (S3/Cloudinary)
  for durable uploads.
- Socket.io connections are not yet authenticated; treat chat as trusted-user
  only until socket auth is added.
