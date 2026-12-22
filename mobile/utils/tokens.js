import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'turbopos_access_token';
const REFRESH_TOKEN_KEY = 'turbopos_refresh_token';
const DEVICE_ID_KEY = 'turbopos_device_id';
const THEME_KEY = 'turbopos_theme_mode';

const DEVICE_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;
const memoryFallback = new Map();
let cachedDeviceId = null;

function isWeb() {
  return Platform.OS === 'web';
}

async function getItem(key) {
  if (isWeb()) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // ignore storage errors
    }
    return memoryFallback.get(key) ?? null;
  }

  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

async function setItem(key, value) {
  if (isWeb()) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
    } catch {
      // ignore storage errors
    }
    memoryFallback.set(key, value);
    return;
  }

  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    memoryFallback.set(key, value);
  }
}

async function deleteItem(key) {
  if (isWeb()) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
    } catch {
      // ignore storage errors
    }
    memoryFallback.delete(key);
    return;
  }

  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    memoryFallback.delete(key);
  }
}

function generateDeviceId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  let result = 'tp_';
  for (let i = 0; i < 21; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function getAccessToken() {
  return getItem(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken() {
  return getItem(REFRESH_TOKEN_KEY);
}

export async function saveTokens(accessToken, refreshToken) {
  await Promise.all([
    setItem(ACCESS_TOKEN_KEY, accessToken),
    setItem(REFRESH_TOKEN_KEY, refreshToken),
  ]);
}

export async function clearTokens() {
  await Promise.all([deleteItem(ACCESS_TOKEN_KEY), deleteItem(REFRESH_TOKEN_KEY)]);
}

export async function getOrCreateDeviceId() {
  if (cachedDeviceId && DEVICE_ID_PATTERN.test(cachedDeviceId)) {
    return cachedDeviceId;
  }
  const existing = await getItem(DEVICE_ID_KEY);
  if (existing && DEVICE_ID_PATTERN.test(existing)) {
    cachedDeviceId = existing;
    return existing;
  }
  const generated = generateDeviceId();
  await setItem(DEVICE_ID_KEY, generated);
  cachedDeviceId = generated;
  return generated;
}

export async function getStoredThemeMode() {
  const value = await getItem(THEME_KEY);
  return value === 'light' || value === 'dark' ? value : null;
}

export async function saveThemeMode(mode) {
  await setItem(THEME_KEY, mode);
}
