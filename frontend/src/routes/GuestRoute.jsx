import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Route guard that redirects authenticated users away from guest-only auth routes to /admin.
 */
export default function GuestRoute() {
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

  if (isAuthenticated) {
    const fromLocation = location.state?.from;
    const redirectTo =
      typeof fromLocation?.pathname === 'string' &&
        (fromLocation.pathname === '/app/pos' || fromLocation.pathname.startsWith('/app/pos/'))
        ? `${fromLocation.pathname}${fromLocation.search ?? ''}${fromLocation.hash ?? ''}`
        : '/app/pos';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
