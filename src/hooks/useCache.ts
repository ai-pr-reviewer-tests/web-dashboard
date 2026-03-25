import { useRef, useCallback } from 'react';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

export function useCache<T>(ttl: number = DEFAULT_TTL) {
  const cache = useRef<Map<string, CacheEntry<T>>>(new Map());

  const get = useCallback(
    (key: string): T | null => {
      const entry = cache.current.get(key);
      if (!entry) return null;

      const isExpired = Date.now() - entry.timestamp > ttl;
      if (isExpired) {
        cache.current.delete(key);
        return null;
      }

      return entry.data;
    },
    [ttl]
  );

  const set = useCallback((key: string, data: T): void => {
    cache.current.set(key, { data, timestamp: Date.now() });
  }, []);

  const invalidate = useCallback((key: string): void => {
    cache.current.delete(key);
  }, []);

  const clear = useCallback((): void => {
    cache.current.clear();
  }, []);

  return { get, set, invalidate, clear };
}
