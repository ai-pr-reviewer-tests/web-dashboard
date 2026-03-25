import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { AuthUser, AuthTokens, UserRole } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (role: UserRole) => boolean;
  hasAllRoles: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = getStoredUser();
    if (savedUser) {
      setUser(savedUser);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Invalid credentials');
      }

      const data = await response.json();
      const authUser: AuthUser = data.user;
      setUser(authUser);
      storeUser(authUser);
      storeTokens(data.tokens);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    clearStoredAuth();
    window.location.href = '/login';
  }, []);

  const hasRole = useCallback(
    (role: UserRole) => user?.roles.includes(role) ?? false,
    [user]
  );

  const hasAllRoles = useCallback(
    (roles: UserRole[]) => roles.every((role) => user?.roles.includes(role)),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        hasRole,
        hasAllRoles,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function getStoredUser(): AuthUser | null {
  try {
    const stored = sessionStorage.getItem('dashboard_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function storeUser(user: AuthUser): void {
  sessionStorage.setItem('dashboard_user', JSON.stringify(user));
}

function storeTokens(tokens: AuthTokens): void {
  document.cookie = `auth_token=${tokens.accessToken}; path=/; secure; httponly; samesite=strict`;
  sessionStorage.setItem('refresh_token_expiry', String(tokens.expiresAt));
}

function clearStoredAuth(): void {
  sessionStorage.removeItem('dashboard_user');
  sessionStorage.removeItem('refresh_token_expiry');
  document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
}
