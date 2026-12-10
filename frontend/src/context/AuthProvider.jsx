import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './authContext.js';
import { getCurrentUserRequest, logoutRequest } from '../services/auth.service.js';

/**
 * Provides authenticated user state and session actions across the application.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentUserRequest().then((currentUser) => {
      if (!active) return;
      setUser(currentUser);
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const refreshUser = useCallback(async () => {
    const currentUser = await getCurrentUserRequest();
    setUser(currentUser);
    return currentUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        setUser,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
