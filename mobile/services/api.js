import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import {
  clearTokens,
  getAccessToken,
  getOrCreateDeviceId,
  getRefreshToken,
  saveTokens,
} from '../utils/tokens';

const DEFAULT_BACKEND_PORT = 1234;

export function resolveApiBaseUrl() {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  // On Expo Go physical devices, derive the dev machine LAN host from hostUri
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    Constants.manifest2?.extra?.expoGo?.debuggerHost;

  if (typeof hostUri === 'string' && hostUri.length > 0 && Platform.OS !== 'web') {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:${DEFAULT_BACKEND_PORT}`;
    }
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_BACKEND_PORT}`;
  }

  return `http://localhost:${DEFAULT_BACKEND_PORT}`;
}

export const API_URL = resolveApiBaseUrl();

let refreshInFlight = null;
let sessionExpiredHandler = null;

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = typeof handler === 'function' ? handler : null;
}

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh-token',
  '/auth/logout',
  '/auth/verify',
  '/auth/recover',
  '/auth/reset-password',
  '/auth/resend-verification',
];

function shouldSkipRefresh(url = '') {
  return SKIP_REFRESH_PATHS.some((path) => url.includes(path));
}

export function normalizeApiError(error, fallbackMessage = 'Ocurrió un error inesperado.') {
  if (!error) {
    return new Error(fallbackMessage);
  }

  const response = error.response;
  const data = response?.data;

  if (!response) {
    const err = new Error(
      'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.',
    );
    err.code = 'NETWORK_ERROR';
    return err;
  }

  const fieldErrors =
    data?.errors && typeof data.errors === 'object' && !Array.isArray(data.errors)
      ? data.errors
      : null;

  const firstFieldError = fieldErrors
    ? (typeof fieldErrors.general === 'string' && fieldErrors.general) ||
      Object.values(fieldErrors).find((msg) => typeof msg === 'string' && msg.length > 0)
    : null;

  const message =
    data?.message ||
    data?.error ||
    firstFieldError ||
    (response.status >= 500
      ? 'Error del servidor. Intenta de nuevo más tarde.'
      : fallbackMessage);

  const normalized = new Error(message);
  normalized.status = response.status;
  if (typeof data?.code === 'string' && data.code) {
    normalized.code = data.code;
  }
  if (fieldErrors) {
    normalized.errors = fieldErrors;
  }
  return normalized;
}

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-Platform': 'mobile',
  },
});

export function refreshSessionTokens() {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        return { status: 'unauthorized', code: 'NO_REFRESH_TOKEN', user: null };
      }

      const deviceId = await getOrCreateDeviceId();

      try {
        const { data } = await axios.post(
          `${API_URL}/api/v1/auth/refresh-token`,
          { refresh_token: refreshToken },
          {
            timeout: 15000,
            headers: {
              'Content-Type': 'application/json',
              'X-Client-Platform': 'mobile',
              'X-Device-Id': deviceId,
              Authorization: `Bearer ${refreshToken}`,
            },
          },
        );

        if (data?.access_token && data?.refresh_token) {
          await saveTokens(data.access_token, data.refresh_token);
          return {
            status: 'ok',
            user: data.user ?? null,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          };
        }

        return { status: 'error', user: null };
      } catch (err) {
        const status = err?.response?.status;
        const code = err?.response?.data?.code ?? null;

        if (status === 409 || code === 'REFRESH_RACE') {
          return { status: 'race', code: 'REFRESH_RACE', user: null };
        }

        if (status === 401 || status === 403) {
          await clearTokens();
          return { status: 'unauthorized', code, user: null };
        }

        return { status: 'error', code, user: null };
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

api.interceptors.request.use(async (config) => {
  const nextConfig = { ...config };
  nextConfig.headers = nextConfig.headers ?? {};
  nextConfig.headers['X-Client-Platform'] = 'mobile';

  const deviceId = await getOrCreateDeviceId();
  nextConfig.headers['X-Device-Id'] = deviceId;

  if (!nextConfig._skipAuthHeader) {
    const token = await getAccessToken();
    if (token && !nextConfig.headers.Authorization) {
      nextConfig.headers.Authorization = `Bearer ${token}`;
    }
  }

  return nextConfig;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest._skipAuthHeader ||
      shouldSkipRefresh(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const refreshResult = await refreshSessionTokens();

    if (refreshResult.status === 'ok') {
      originalRequest.headers = originalRequest.headers ?? {};
      originalRequest.headers.Authorization = `Bearer ${refreshResult.accessToken}`;
      return api(originalRequest);
    }

    if (refreshResult.status === 'race') {
      const latestAccessToken = await getAccessToken();
      if (latestAccessToken) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${latestAccessToken}`;
        return api(originalRequest);
      }
    }

    if (refreshResult.status === 'unauthorized') {
      sessionExpiredHandler?.();
    }

    return Promise.reject(error);
  },
);

export async function checkBackendHealth() {
  try {
    const { data } = await axios.get(`${API_URL}/health`, { timeout: 5000 });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: normalizeApiError(error, 'Backend no disponible.') };
  }
}
