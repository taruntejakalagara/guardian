// eslint-disable-next-line @typescript-eslint/no-var-requires
const axiosModule = require('axios/dist/browser/axios.cjs');
const axios = axiosModule.default || axiosModule;
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL, API_TIMEOUT_MS } from '../constants/config';

// ─── SECURE STORE KEYS ───────────────────────────────────────────────────────
const KEY_ACCESS_TOKEN = 'hbg_access_token';
const KEY_REFRESH_TOKEN = 'hbg_refresh_token';

// ─── TOKEN PERSISTENCE HELPERS ───────────────────────────────────────────────
export async function persistTokens(accessToken: string, refreshToken: string): Promise<void> {
  await SecureStore.setItemAsync(KEY_ACCESS_TOKEN, accessToken);
  await SecureStore.setItemAsync(KEY_REFRESH_TOKEN, refreshToken);
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_ACCESS_TOKEN);
  await SecureStore.deleteItemAsync(KEY_REFRESH_TOKEN);
}

export async function getStoredAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_ACCESS_TOKEN);
}

export async function getStoredRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_REFRESH_TOKEN);
}

// ─── CREATE AXIOS INSTANCE ───────────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── FLAG TO PREVENT MULTIPLE SIMULTANEOUS REFRESH CALLS ────────────────────
let isRefreshing = false;
let refreshPromise: Promise<string> | null = null;

// ─── REFRESH TOKEN LOGIC ─────────────────────────────────────────────────────
async function refreshAccessToken(): Promise<string> {
  const storedRefreshToken = await getStoredRefreshToken();

  if (!storedRefreshToken) {
    throw new Error('No refresh token available');
  }

  // Use raw axios (not our intercepted instance) to avoid infinite loop
  const response = await axios.post<{ accessToken: string; refreshToken: string }>(
    `${API_BASE_URL}/auth/refresh`,
    { refreshToken: storedRefreshToken }
  );

  const { accessToken, refreshToken } = response.data;

  // Persist the new tokens
  await persistTokens(accessToken, refreshToken);

  return accessToken;
}

// ─── REQUEST INTERCEPTOR: attach Bearer token ───────────────────────────────
api.interceptors.request.use(
  async (config: AxiosRequestConfig): Promise<AxiosRequestConfig> => {
    // Skip auth header for login/register/refresh — they don't need it
    const publicRoutes = ['/auth/login', '/auth/register', '/auth/refresh'];
    const isPublicRoute = publicRoutes.some((route) => config.url?.endsWith(route));

    if (!isPublicRoute) {
      const token = await getStoredAccessToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error: any) => Promise.reject(error)
);

// ─── RESPONSE INTERCEPTOR: auto-refresh on 401 ──────────────────────────────
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: any) => {
    const originalRequest = error.config;

    // If 401 and we haven't already tried to refresh on this request
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Deduplicate: if a refresh is already in flight, wait for it
        if (isRefreshing && refreshPromise) {
          const newToken = await refreshPromise;
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
          return api(originalRequest);
        }

        // Start a new refresh
        isRefreshing = true;
        refreshPromise = refreshAccessToken();

        const newAccessToken = await refreshPromise;

        isRefreshing = false;
        refreshPromise = null;

        // Retry the original request with the fresh token
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed — clear tokens so the app can redirect to login
        isRefreshing = false;
        refreshPromise = null;
        await clearTokens();

        // Dispatch a custom event that App.tsx listens to for forced logout
        // (see App.tsx onTokenExpired handler)
        throw new Error('SESSION_EXPIRED');
      }
    }

    // For any other error, extract the message cleanly
    const message = error.response?.data?.error || error.message || 'Request failed';
    throw new Error(message);
  }
);

export default api;
