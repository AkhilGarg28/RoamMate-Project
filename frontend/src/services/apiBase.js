import axios from 'axios';

const trimTrailingSlashes = (value) => String(value || '').replace(/\/+$/, '');

export const getApiBaseUrl = () => {
  const raw = import.meta.env.VITE_API_URL;
  // Empty string = same-origin deployment (backend serves the frontend).
  if (raw === '') return '/api';
  const configuredBase = trimTrailingSlashes(raw || 'http://localhost:5000/api');
  return configuredBase.endsWith('/api') ? configuredBase : `${configuredBase}/api`;
};

export const API_BASE_URL = getApiBaseUrl();

export const getServerBaseUrl = () => {
  const socketUrl = import.meta.env.VITE_SOCKET_URL;
  if (socketUrl !== undefined && socketUrl !== null) return trimTrailingSlashes(socketUrl);
  return API_BASE_URL.replace(/\/api$/, '');
};

// The backend runs on a free tier that sleeps when idle; the first request
// after a break can take up to a minute. Wake it early (on app load) and
// let callers await readiness instead of failing with a network error.
let wakePromise = null;
export const wakeServer = () => {
  if (!wakePromise) {
    wakePromise = (async () => {
      for (let attempt = 0; attempt < 6; attempt += 1) {
        try {
          await axios.get(`${API_BASE_URL}/health`, { timeout: 20000 });
          return true;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 3000));
        }
      }
      wakePromise = null;
      return false;
    })();
  }
  return wakePromise;
};

// Google sign-in is only shown when a client ID is configured.
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Global axios interceptor — clears session and redirects to login on auth failures
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const errorMsg = error.response?.data?.error || '';

    const isAuthError =
      status === 401 ||
      (status === 400 && errorMsg === 'Invalid token');

    if (isAuthError) {
      // Clear stale credentials
      localStorage.removeItem('roammate_token');
      localStorage.removeItem('roammate_user');
      // Redirect to login if not already there
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);
