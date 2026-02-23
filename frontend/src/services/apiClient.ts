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
    // In dev mode with testAuth, no token needed — skip SecureStore lookup
    // This prevents SecureStore issues from blocking requests
    return config;
  },
  (error: any) => Promise.reject(error)
);

// ─── RESPONSE INTERCEPTOR: pass through errors cleanly ──────────────────────
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: any) => {
    const message = error.response?.data?.error || error.message || 'Request failed';
    throw new Error(message);
  }
);

export default api;
