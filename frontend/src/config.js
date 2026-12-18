// Central frontend configuration.
// In production set VITE_API_URL (and optionally VITE_SOCKET_URL) in the
// hosting provider's environment variables, e.g.
//   VITE_API_URL=https://api.yourdomain.com
// Values are baked in at build time by Vite, so rebuild after changing them.
const trimTrailingSlash = (url) => url.replace(/\/+$/, '');

// Set VITE_API_URL="" for single-service deployments where the backend
// serves the frontend, so API calls stay on the same origin.
export const API_BASE_URL = trimTrailingSlash(
  import.meta.env.VITE_API_URL ?? 'http://localhost:5000'
);

// Socket.io runs on the same server as the API unless overridden.
export const SOCKET_URL = trimTrailingSlash(
  import.meta.env.VITE_SOCKET_URL ?? API_BASE_URL
);

// Google OAuth client ID for "Sign in with Google" (same value as the
// backend's GOOGLE_CLIENT_ID). Empty/unset hides the Google button.
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
