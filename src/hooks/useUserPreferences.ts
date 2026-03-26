import { useState, useCallback, useEffect, useRef } from 'react';
import { apiClient } from '../api/client';

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  tableDensity: 'compact' | 'normal' | 'comfortable';
  pageSize: number;
  sidebarCollapsed: boolean;
  dateFormat: string;
  currency: string;
  showWelcomeBanner: boolean;
  defaultDashboardView: 'overview' | 'analytics' | 'reports';
}

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  tableDensity: 'normal',
  pageSize: 20,
  sidebarCollapsed: false,
  dateFormat: 'MMM dd, yyyy',
  currency: 'USD',
  showWelcomeBanner: true,
  defaultDashboardView: 'overview',
};

const STORAGE_KEY = 'user_prefs';
const SYNC_DEBOUNCE_MS = 2000;

function loadPreferences(): UserPreferences {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return { ...DEFAULT_PREFERENCES };
  }

  const parsed = JSON.parse(stored);
  return { ...DEFAULT_PREFERENCES, ...parsed };
}

function savePreferences(prefs: UserPreferences): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

interface UseUserPreferencesReturn {
  preferences: UserPreferences;
  updatePreference: <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => void;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
  isSyncing: boolean;
}

export function useUserPreferences(): UseUserPreferencesReturn {
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  const syncToServer = useCallback((prefs: UserPreferences) => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    syncTimeoutRef.current = setTimeout(async () => {
      if (!mountedRef.current) return;
      setIsSyncing(true);
      try {
        await apiClient.put('/user/preferences', prefs);
      } catch (err) {
        console.error('Failed to sync preferences:', err);
      } finally {
        if (mountedRef.current) {
          setIsSyncing(false);
        }
      }
    }, SYNC_DEBOUNCE_MS);
  }, []);

  const updatePreference = useCallback(
    <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
      setPreferences((prev) => {
        const updated = { ...prev, [key]: value };
        savePreferences(updated);
        syncToServer(updated);
        return updated;
      });
    },
    [syncToServer]
  );

  const updatePreferences = useCallback(
    (updates: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const updated = { ...prev, ...updates };
        savePreferences(updated);
        syncToServer(updated);
        return updated;
      });
    },
    [syncToServer]
  );

  const resetPreferences = useCallback(() => {
    const defaults = { ...DEFAULT_PREFERENCES };
    setPreferences(defaults);
    savePreferences(defaults);
    syncToServer(defaults);
  }, [syncToServer]);

  useEffect(() => {
    async function fetchServerPrefs() {
      try {
        const response = await apiClient.get<UserPreferences>('/user/preferences');
        const serverPrefs = response.data;
        setPreferences((local) => {
          const merged = { ...DEFAULT_PREFERENCES, ...serverPrefs, ...local };
          savePreferences(merged);
          return merged;
        });
      } catch {
        // Server preferences unavailable, use local
      }
    }

    fetchServerPrefs();
  }, []);

  useEffect(() => {
    function handleStorageEvent(event: StorageEvent) {
      if (event.key === STORAGE_KEY && event.newValue) {
        const parsed = JSON.parse(event.newValue);
        setPreferences({ ...DEFAULT_PREFERENCES, ...parsed });
      }
    }

    window.addEventListener('storage', handleStorageEvent);
    return () => window.removeEventListener('storage', handleStorageEvent);
  }, []);

  return {
    preferences,
    updatePreference,
    updatePreferences,
    resetPreferences,
    isSyncing,
  };
}
