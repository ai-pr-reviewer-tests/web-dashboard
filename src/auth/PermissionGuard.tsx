import React from 'react';
import { useAuthContext } from './AuthContext';
import type { UserRole } from '../types';

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredRoles: UserRole[];
  fallback?: React.ReactNode;
}

/**
 * Guards content based on user roles.
 * User must have ALL of the required roles to see the content.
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

  const hasPermission = requiredRoles.every((role) =>
    user.roles.includes(role)
  );

  if (!hasPermission) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
