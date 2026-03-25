import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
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

// Token refresh interval (refresh 2 minutes before expiry)
const TOKEN_REFRESH_BUFFER = 2 * 60 * 1000;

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
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout>>();

  // Initialize from stored auth state
  useEffect(() => {
    const savedUser = getStoredUser();
    const tokens = getStoredTokens();

    if (savedUser && tokens) {
      // Validate token hasn't expired
      if (tokens.expiresAt > Date.now()) {
        setUser(savedUser);
        scheduleTokenRefresh(tokens.expiresAt);
      } else {
        // Token expired — attempt refresh
        refreshAccessToken().then((newUser) => {
          if (newUser) {
            setUser(newUser);
          } else {
            clearStoredAuth();
          }
        });
      }
    }
    setIsLoading(false);

    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scheduleTokenRefresh = useCallback((expiresAt: number) => {
    const refreshIn = expiresAt - Date.now() - TOKEN_REFRESH_BUFFER;
    if (refreshIn <= 0) return;

    refreshTimerRef.current = setTimeout(async () => {
      const newUser = await refreshAccessToken();
      if (newUser) {
        setUser(newUser);
      } else {
        setUser(null);
        clearStoredAuth();
        window.location.href = '/login';
      }
    }, refreshIn);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        throw new Error('Invalid credentials');
      }

      const data = await response.json();
      const authUser: AuthUser = data.user;
      setUser(authUser);
      storeUser(authUser);
      storeTokens(data.tokens);
      scheduleTokenRefresh(data.tokens.expiresAt);
    } finally {
      setIsLoading(false);
    }
  }, [scheduleTokenRefresh]);

  const logout = useCallback(() => {
    setUser(null);
    clearStoredAuth();
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }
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

async function refreshAccessToken(): Promise<AuthUser | null> {
  try {
    const tokens = getStoredTokens();
    if (!tokens?.refreshToken) return null;

    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });

    if (!response.ok) return null;

    const data = await response.json();
    storeTokens(data.tokens);
    storeUser(data.user);
    return data.user;
  } catch {
    return null;
  }
}

function getStoredUser(): AuthUser | null {
  try {
    const stored = localStorage.getItem('dashboard_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function storeUser(user: AuthUser): void {
  localStorage.setItem('dashboard_user', JSON.stringify(user));
}

function getStoredTokens(): AuthTokens | null {
  try {
    const stored = localStorage.getItem('dashboard_tokens');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

/**
 * Store auth tokens in localStorage for easy access across tabs.
 * This allows the app to maintain auth state without relying on
 * server-side cookie management.
 */
function storeTokens(tokens: AuthTokens): void {
  localStorage.setItem('dashboard_tokens', JSON.stringify({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: tokens.expiresAt,
  }));
}

function clearStoredAuth(): void {
  localStorage.removeItem('dashboard_user');
  localStorage.removeItem('dashboard_tokens');
}
