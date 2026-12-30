import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from './authContext.js';
import {
  ADMIN_ACCESS_PERMISSIONS,
  derivePermissionsFromRoles,
} from '../data/adminData.js';
import {
  getCurrentSessionRequest,
  logoutRequest,
  refreshSessionRequest,
  setSessionExpiredHandler,
} from '../services/auth.service.js';

const AUTH_CHANNEL_NAME = 'hidramax_auth';
const REFRESH_INTERVAL_MS = 12 * 60 * 1000;
const MIN_REFRESH_GAP_MS = 11 * 60 * 1000;

function extractRoles(user) {
  if (!user) return [];
  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles.filter((r) => typeof r === 'string' && r.trim());
  }
  if (typeof user.role === 'string' && user.role.trim()) {
    return [user.role.trim()];
  }
  return [];
}

/**
 * Provides authenticated user state, tenant, RBAC helpers, and session actions across the app.
 */
export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [tenant, setTenantState] = useState(null);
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
    if (!nextUserOrUpdater) {
      setTenantState(null);
    }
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
          setTenantState(null);
          setHasCheckedSession(true);
        } else if ((message.type === 'login' || message.type === 'refreshed') && message.user) {
          lastVerifiedAtRef.current = Date.now();
          setUserState(message.user);
          if (message.tenant) setTenantState(message.tenant);
          setHasCheckedSession(true);
        }
      };
    }

    setSessionExpiredHandler(() => {
      lastVerifiedAtRef.current = 0;
      setUserState(null);
      setTenantState(null);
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
        const session = await getCurrentSessionRequest();
        if (!active) return;
        if (session?.user) {
          lastVerifiedAtRef.current = Date.now();
          setUserState(session.user);
          setTenantState(session.tenant ?? null);
        }
        return;
      }

      if (result.status === 'unauthorized') {
        lastVerifiedAtRef.current = 0;
        setUserState(null);
        setTenantState(null);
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
    const session = await getCurrentSessionRequest();
    if (!isMountedRef.current) return session?.user ?? null;
    lastVerifiedAtRef.current = session?.user ? Date.now() : 0;
    setUserState(session?.user ?? null);
    setTenantState(session?.tenant ?? null);
    setHasCheckedSession(true);
    return session?.user ?? null;
  }, []);

  const refreshUser = useCallback(async () => {
    const session = await getCurrentSessionRequest();
    if (!isMountedRef.current) return session?.user ?? null;
    lastVerifiedAtRef.current = session?.user ? Date.now() : 0;
    setUserState(session?.user ?? null);
    setTenantState(session?.tenant ?? null);
    setHasCheckedSession(true);
    return session?.user ?? null;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      lastVerifiedAtRef.current = 0;
      setUserState(null);
      setTenantState(null);
      setHasCheckedSession(true);
      channelRef.current?.postMessage({ type: 'logout' });
    }
  }, []);

  const rbac = useMemo(() => {
    const rawRoles = extractRoles(user);
    // If an authenticated dev user arrives with no role field yet, default to owner so backoffice stays reachable.
    const roles = user && rawRoles.length === 0 ? ['owner'] : rawRoles;
    const primaryRole = roles[0] ?? null;
    const permissions = Array.isArray(user?.permissions)
      ? user.permissions
      : derivePermissionsFromRoles(roles);
    const permissionSet = new Set(permissions);
    const can = (code) => permissionSet.has(code);
    const canAny = (codes = []) => codes.some((code) => permissionSet.has(code));
    const isOwner = roles.includes('owner');
    const hasAdminAccess =
      isOwner ||
      roles.some((r) => r === 'admin' || r === 'supervisor' || r === 'inventory') ||
      canAny(ADMIN_ACCESS_PERMISSIONS);

    return {
      roles,
      primaryRole,
      permissions,
      can,
      canAny,
      isOwner,
      hasAdminAccess,
    };
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        tenant,
        isAuthenticated,
        isLoading,
        ...rbac,
        setUser,
        setTenant: setTenantState,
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
