import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Route guard nested under ProtectedRoute that restricts /app/admin/*
 * to users with administrative permissions or roles.
 */
export default function AdminRoute() {
  const { hasAdminAccess } = useAuth();

  if (!hasAdminAccess) {
    return <Navigate to="/app/pos" replace />;
  }

  return <Outlet />;
}
