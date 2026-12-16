import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthContext } from './authContext.js';
import {
  getCurrentUserRequest,
  logoutRequest,
  refreshSessionRequest,
  setSessionExpiredHandler,
} from '../services/auth.service.js';

const AUTH_CHANNEL_NAME = 'hidramax_auth';
const REFRESH_INTERVAL_MS = 12 * 60 * 1000;
const MIN_REFRESH_GAP_MS = 11 * 60 * 1000;

/**
 * Provides authenticated user state and session actions across the application.
 */
export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const lastVerifiedAtRef = useRef(0);
  const channelRef = useRef(null);
  const isMountedRef = useRef(true);
  const isAuthenticated = Boolean(user);
  const isLoading = !isAuthenticated && !hasCheckedSession;

  const setUser = useCallback((nextUserOrUpdater) => {
    if (typeof nextUserOrUpdater === 'function') {
      setUserState(nextUserOrUpdater);
      setHasCheckedSession(true);
      return;
    }

    setUserState(nextUserOrUpdater);
    setHasCheckedSession(true);
    if (nextUserOrUpdater) {
      lastVerifiedAtRef.current = Date.now();
      channelRef.current?.postMessage({ type: 'login', user: nextUserOrUpdater });
    } else {
      lastVerifiedAtRef.current = 0;
      channelRef.current?.postMessage({ type: 'logout' });
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const channel =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(AUTH_CHANNEL_NAME) : null;
    channelRef.current = channel;

    if (channel) {
      channel.onmessage = (event) => {
        const message = event.data;
        if (!message || typeof message !== 'object') return;

        if (message.type === 'logout') {
          lastVerifiedAtRef.current = 0;
          setUserState(null);
          setHasCheckedSession(true);
        } else if ((message.type === 'login' || message.type === 'refreshed') && message.user) {
          lastVerifiedAtRef.current = Date.now();
          setUserState(message.user);
          setHasCheckedSession(true);
        }
      };
    }

    setSessionExpiredHandler(() => {
      lastVerifiedAtRef.current = 0;
      setUserState(null);
      setHasCheckedSession(true);
      channelRef.current?.postMessage({ type: 'logout' });
    });

    return () => {
      isMountedRef.current = false;
      setSessionExpiredHandler(null);
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    let active = true;

    const performSilentRefresh = async () => {
      if (Date.now() - lastVerifiedAtRef.current < MIN_REFRESH_GAP_MS) {
        return;
      }

      const result = await refreshSessionRequest();
      if (!active) return;

      if (result.status === 'ok') {
        lastVerifiedAtRef.current = Date.now();
        if (result.user) {
          setUserState(result.user);
          channelRef.current?.postMessage({ type: 'refreshed', user: result.user });
        }
        return;
      }

      if (result.status === 'race') {
        const syncedUser = await getCurrentUserRequest();
        if (!active) return;
        if (syncedUser) {
          lastVerifiedAtRef.current = Date.now();
          setUserState(syncedUser);
        }
        return;
      }

      if (result.status === 'unauthorized') {
        lastVerifiedAtRef.current = 0;
        setUserState(null);
        setHasCheckedSession(true);
        channelRef.current?.postMessage({ type: 'logout' });
      }
    };

    const intervalId = window.setInterval(() => {
      void performSilentRefresh();
    }, REFRESH_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastVerifiedAtRef.current >= REFRESH_INTERVAL_MS
      ) {
        void performSilentRefresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated]);

  const ensureSession = useCallback(async () => {
    const currentUser = await getCurrentUserRequest();
    if (!isMountedRef.current) return currentUser;
    lastVerifiedAtRef.current = currentUser ? Date.now() : 0;
    setUserState(currentUser);
    setHasCheckedSession(true);
    return currentUser;
  }, []);

  const refreshUser = useCallback(async () => {
    const currentUser = await getCurrentUserRequest();
    if (!isMountedRef.current) return currentUser;
    lastVerifiedAtRef.current = currentUser ? Date.now() : 0;
    setUserState(currentUser);
    setHasCheckedSession(true);
    return currentUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      lastVerifiedAtRef.current = 0;
      setUserState(null);
      setHasCheckedSession(true);
      channelRef.current?.postMessage({ type: 'logout' });
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        setUser,
        ensureSession,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
