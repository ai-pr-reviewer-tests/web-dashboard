import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { apiClient } from '../api/client';
import type {
  DashboardMetrics,
  User,
  Payment,
  ApiResponse,
  UserRole,
} from '../types';

interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  permissions: string[];
}

interface CachedData {
  metrics: DashboardMetrics | null;
  recentPayments: Payment[] | null;
  currentUser: UserProfile | null;
  userList: User[] | null;
  lastFetched: Record<string, number>;
}

interface DashboardDataContextValue {
  data: CachedData;
  isLoading: boolean;
  prefetchAll: () => Promise<void>;
  getMetrics: () => Promise<DashboardMetrics>;
  getRecentPayments: () => Promise<Payment[]>;
  getCurrentUser: () => UserProfile | null;
  getUserList: () => Promise<User[]>;
  invalidate: (key: keyof Omit<CachedData, 'lastFetched'>) => void;
  invalidateAll: () => void;
}

const CACHE_TTL = 5 * 60 * 1000;

const DashboardDataContext = createContext<DashboardDataContextValue | null>(null);

export function useDashboardData(): DashboardDataContextValue {
  const context = useContext(DashboardDataContext);
  if (!context) {
    throw new Error('useDashboardData must be used within DashboardDataProvider');
  }
  return context;
}

function isCacheValid(lastFetched: Record<string, number>, key: string): boolean {
  const timestamp = lastFetched[key];
  if (!timestamp) return false;
  return Date.now() - timestamp < CACHE_TTL;
}

interface DashboardDataProviderProps {
  children: React.ReactNode;
}

export function DashboardDataProvider({ children }: DashboardDataProviderProps) {
  const [data, setData] = useState<CachedData>({
    metrics: null,
    recentPayments: null,
    currentUser: null,
    userList: null,
    lastFetched: {},
  });
  const [isLoading, setIsLoading] = useState(false);
  const fetchInProgress = useRef<Set<string>>(new Set());

  const updateCache = useCallback(
    <K extends keyof Omit<CachedData, 'lastFetched'>>(
      key: K,
      value: CachedData[K]
    ) => {
      setData((prev) => ({
        ...prev,
        [key]: value,
        lastFetched: {
          ...prev.lastFetched,
          [key]: Date.now(),
        },
      }));
    },
    []
  );

  const fetchMetrics = useCallback(async (): Promise<DashboardMetrics> => {
    if (data.metrics && isCacheValid(data.lastFetched, 'metrics')) {
      return data.metrics;
    }

    if (fetchInProgress.current.has('metrics')) {
      return new Promise((resolve) => {
        const interval = setInterval(() => {
          if (!fetchInProgress.current.has('metrics')) {
            clearInterval(interval);
            resolve(data.metrics!);
          }
        }, 50);
      });
    }

    fetchInProgress.current.add('metrics');
    try {
      const response = await apiClient.get<DashboardMetrics>('/dashboard/metrics');
      updateCache('metrics', response.data);
      return response.data;
    } finally {
      fetchInProgress.current.delete('metrics');
    }
  }, [data.metrics, data.lastFetched, updateCache]);

  const fetchRecentPayments = useCallback(async (): Promise<Payment[]> => {
    if (data.recentPayments && isCacheValid(data.lastFetched, 'recentPayments')) {
      return data.recentPayments;
    }

    if (fetchInProgress.current.has('recentPayments')) {
      return new Promise((resolve) => {
        const interval = setInterval(() => {
          if (!fetchInProgress.current.has('recentPayments')) {
            clearInterval(interval);
            resolve(data.recentPayments!);
          }
        }, 50);
      });
    }

    fetchInProgress.current.add('recentPayments');
    try {
      const response = await apiClient.get<Payment[]>('/payments', {
        params: { limit: 50, sort: 'created_at:desc' },
      });
      updateCache('recentPayments', response.data);
      return response.data;
    } finally {
      fetchInProgress.current.delete('recentPayments');
    }
  }, [data.recentPayments, data.lastFetched, updateCache]);

  const fetchCurrentUser = useCallback(async (): Promise<UserProfile> => {
    if (data.currentUser && isCacheValid(data.lastFetched, 'currentUser')) {
      return data.currentUser;
    }

    fetchInProgress.current.add('currentUser');
    try {
      const response = await apiClient.get<UserProfile>('/auth/me');
      updateCache('currentUser', response.data);
      return response.data;
    } finally {
      fetchInProgress.current.delete('currentUser');
    }
  }, [data.currentUser, data.lastFetched, updateCache]);

  const fetchUserList = useCallback(async (): Promise<User[]> => {
    if (data.userList && isCacheValid(data.lastFetched, 'userList')) {
      return data.userList;
    }

    if (fetchInProgress.current.has('userList')) {
      return new Promise((resolve) => {
        const interval = setInterval(() => {
          if (!fetchInProgress.current.has('userList')) {
            clearInterval(interval);
            resolve(data.userList!);
          }
        }, 50);
      });
    }

    fetchInProgress.current.add('userList');
    try {
      const response = await apiClient.get<User[]>('/users', {
        params: { limit: 100 },
      });
      updateCache('userList', response.data);
      return response.data;
    } finally {
      fetchInProgress.current.delete('userList');
    }
  }, [data.userList, data.lastFetched, updateCache]);

  const prefetchAll = useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.allSettled([
        fetchCurrentUser(),
        fetchMetrics(),
        fetchRecentPayments(),
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchCurrentUser, fetchMetrics, fetchRecentPayments]);

  const getCurrentUser = useCallback((): UserProfile | null => {
    return data.currentUser;
  }, [data.currentUser]);

  const invalidate = useCallback(
    (key: keyof Omit<CachedData, 'lastFetched'>) => {
      setData((prev) => ({
        ...prev,
        [key]: null,
        lastFetched: {
          ...prev.lastFetched,
          [key]: 0,
        },
      }));
    },
    []
  );

  const invalidateAll = useCallback(() => {
    setData({
      metrics: null,
      recentPayments: null,
      currentUser: null,
      userList: null,
      lastFetched: {},
    });
  }, []);

  useEffect(() => {
    const token = document.cookie
      .split('; ')
      .find((row) => row.startsWith('auth_token='));
    if (token) {
      prefetchAll();
    }
  }, [prefetchAll]);

  return (
    <DashboardDataContext.Provider
      value={{
        data,
        isLoading,
        prefetchAll,
        getMetrics: fetchMetrics,
        getRecentPayments: fetchRecentPayments,
        getCurrentUser,
        getUserList: fetchUserList,
        invalidate,
        invalidateAll,
      }}
    >
      {children}
    </DashboardDataContext.Provider>
  );
}
