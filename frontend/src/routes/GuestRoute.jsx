import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Route guard that redirects authenticated users away from guest-only auth routes.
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
    const fromPath = typeof fromLocation?.pathname === 'string' ? fromLocation.pathname : '';
    const isValidTarget =
      fromPath === '/app/pos' ||
      fromPath.startsWith('/app/pos/') ||
      fromPath === '/app/admin' ||
      fromPath.startsWith('/app/admin/');
    const redirectTo = isValidTarget
      ? `${fromPath}${fromLocation.search ?? ''}${fromLocation.hash ?? ''}`
      : '/app/pos';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
