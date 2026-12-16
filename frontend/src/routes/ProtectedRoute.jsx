import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Route guard that ensures an authenticated session before rendering protected /admin routes.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, isLoading, ensureSession } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (isLoading) {
      void ensureSession();
    }
  }, [isLoading, ensureSession]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-md"
      >
        Verificando sesión...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
