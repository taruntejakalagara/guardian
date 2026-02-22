import api, { persistTokens, clearTokens } from './apiClient';
import { User } from '../store/slices/authSlice';

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

interface TokenRefreshResponse {
  accessToken: string;
  refreshToken: string;
}

// ─── AUTH SERVICE ────────────────────────────────────────────────────────────
export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/login', {
      email,
      password,
    });

    // Persist tokens to SecureStore so the interceptor can use them
    await persistTokens(response.data.accessToken, response.data.refreshToken);

    return response.data;
  },

  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/register', {
      email,
      password,
      name,
    });

    // Persist tokens to SecureStore
    await persistTokens(response.data.accessToken, response.data.refreshToken);

    return response.data;
  },

  async refreshToken(token: string): Promise<TokenRefreshResponse> {
    const response = await api.post<TokenRefreshResponse>('/auth/refresh', {
      refreshToken: token,
    });

    // Persist new tokens
    await persistTokens(response.data.accessToken, response.data.refreshToken);

    return response.data;
  },

  async logout(): Promise<void> {
    await clearTokens();
  },
};
