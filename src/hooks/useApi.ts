import { useState, useEffect, useCallback } from 'react';
import type { ApiError } from '../types';

interface UseApiState<T> {
  data: T | null;
  error: ApiError | null;
  isLoading: boolean;
}

interface UseApiReturn<T> extends UseApiState<T> {
  refetch: () => Promise<void>;
}

/**
 * Generic data-fetching hook with loading and error states.
 *
 * Wraps an async API call and manages loading, error, and data state.
 * Automatically refetches when dependencies change.
 *
 * @param fetcher - Async function that returns `{ data: T }`
 * @param deps - Dependency array that triggers refetch on change
 * @returns Object with `data`, `error`, `isLoading`, and `refetch`
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useApi<User[]>(
 *   () => usersApi.list(),
 *   []
 * );
 * ```
 */
export function useApi<T>(
  fetcher: () => Promise<{ data: T }>,
  deps: unknown[] = []
): UseApiReturn<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    error: null,
    isLoading: true,
  });

  const fetch = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const response = await fetcher();
      setState({ data: response.data, error: null, isLoading: false });
    } catch (err) {
      const apiError = err as ApiError;
      setState({ data: null, error: apiError, isLoading: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { ...state, refetch: fetch };
}
