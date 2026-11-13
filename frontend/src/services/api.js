import axios from 'axios';

// Same default as in recipes.js: the backend URL including /api
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

// Shared API client (B-05). Everyone in the team uses this instead of plain fetch.
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // sends the httpOnly refresh cookie
});

// The access token lives in memory only (never in localStorage).
let accessToken = null;
let onAuthFailure = () => {};

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

// The auth context (B-06) registers a function here that logs the user out.
export function setAuthFailureHandler(handler) {
  onAuthFailure = handler;
}

// Attach the token to every request automatically.
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// One refresh at a time, even if several requests fail together.
let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_URL}/auth/refresh`, null, { withCredentials: true })
      .then((response) => {
        accessToken = response.data.accessToken; // field name: confirm with person A
        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// These calls never trigger a refresh (a wrong password is not an expired token).
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

// On a 401: try one refresh, repeat the request, otherwise log the user out.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retried && !NO_REFRESH.includes(original.url)) {
      original._retried = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        accessToken = null;
        onAuthFailure();
      }
    }
    return Promise.reject(error);
  },
);

// The backend always answers errors as { error: { message, details } } (A-02).
export function getErrorMessage(error) {
  return error.response?.data?.error?.message ?? 'Something went wrong. Please try again.';
}

export default api;
