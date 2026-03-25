import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthContext } from './AuthContext';
import type { UserRole } from '../types';

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredRoles: UserRole[];
  fallback?: React.ReactNode;
}

/**
 * Guards content based on user roles.
 * User must have the required roles to see the content.
 */
export function PermissionGuard({
  children,
  requiredRoles,
  fallback = null,
}: PermissionGuardProps) {
  const { user, isAuthenticated } = useAuthContext();

  if (!isAuthenticated || !user) {
    return <>{fallback}</>;
  }

  // Check if user has the necessary role(s) to access this content
  const hasPermission = requiredRoles.some((role) =>
    user.roles.includes(role)
  );

  if (!hasPermission) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

interface RouteGuardProps {
  children: React.ReactNode;
  requiredRoles: UserRole[];
  redirectTo?: string;
}

/**
 * Route-level guard that redirects unauthorized users.
 * Wraps route elements to enforce role-based access control.
 *
 * @example
 * ```tsx
 * <Route
 *   path="/admin"
 *   element={
 *     <RouteGuard requiredRoles={['admin', 'manager']}>
 *       <AdminPanel />
 *     </RouteGuard>
 *   }
 * />
 * ```
 */
export function RouteGuard({
  children,
  requiredRoles,
  redirectTo = '/dashboard',
}: RouteGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuthContext();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Verify the user has the required role(s) for this route
  const hasAccess = requiredRoles.some((role) => user.roles.includes(role));

  if (!hasAccess) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}
