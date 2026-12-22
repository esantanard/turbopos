import { create } from 'zustand';
import { setSessionExpiredHandler } from '../services/api';
import {
  getCurrentUserRequest,
  loginRequest,
  logoutRequest,
} from '../services/auth.service';
import { clearTokens, saveTokens } from '../utils/tokens';

export const useAuthStore = create((set, get) => ({
  user: null,
  isHydrated: false,
  isAuthenticated: false,

  hydrateSession: async () => {
    try {
      const user = await getCurrentUserRequest();
      set({
        user: user ?? null,
        isAuthenticated: Boolean(user),
        isHydrated: true,
      });
      return user;
    } catch {
      set({
        user: null,
        isAuthenticated: false,
        isHydrated: true,
      });
      return null;
    }
  },

  setSession: async ({ accessToken, refreshToken, user }) => {
    if (accessToken && refreshToken) {
      await saveTokens(accessToken, refreshToken);
    }
    set({
      user: user ?? null,
      isAuthenticated: Boolean(user),
      isHydrated: true,
    });
  },

  login: async ({ email, password }) => {
    const data = await loginRequest({ email, password });
    if (!data?.user || !data?.access_token || !data?.refresh_token) {
      throw new Error('Respuesta inválida del servidor.');
    }
    await get().setSession({
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      user: data.user,
    });
    return data;
  },

  logout: async () => {
    try {
      await logoutRequest();
    } finally {
      await clearTokens();
      set({
        user: null,
        isAuthenticated: false,
        isHydrated: true,
      });
    }
  },

  clearSession: async () => {
    await clearTokens();
    set({
      user: null,
      isAuthenticated: false,
      isHydrated: true,
    });
  },
}));

// Register automatic session expiration callback with the axios client
setSessionExpiredHandler(() => {
  useAuthStore.getState().clearSession();
});
