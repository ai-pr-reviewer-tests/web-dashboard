import { useState, useCallback, useEffect } from 'react';
import { auditApi } from '../api/auditApi';
import type {
  AuditLogEntry,
  AuditLogFilters,
  AuditAction,
} from '../types/audit';
import type { ApiError } from '../types';

interface UseAuditLogState {
  entries: AuditLogEntry[];
  total: number;
  totalPages: number;
  isLoading: boolean;
  error: ApiError | null;
}

interface UseAuditLogReturn extends UseAuditLogState {
  filters: AuditLogFilters;
  setPage: (page: number) => void;
  setActionFilter: (action: AuditAction | undefined) => void;
  setDateRange: (startDate?: string, endDate?: string) => void;
  refetch: () => Promise<void>;
}

export function useAuditLog(userId: string): UseAuditLogReturn {
  const [state, setState] = useState<UseAuditLogState>({
    entries: [],
    total: 0,
    totalPages: 0,
    isLoading: true,
    error: null,
  });

  const [filters, setFilters] = useState<AuditLogFilters>({
    page: 1,
    perPage: 25,
  });

  const fetchLog = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const response = await auditApi.getUserAuditLog(userId, filters);
      const data = response.data as unknown as {
        entries: AuditLogEntry[];
        total: number;
        totalPages: number;
      };
      setState({
        entries: data.entries,
        total: data.total,
        totalPages: data.totalPages,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: err as ApiError,
      }));
    }
  }, [userId, filters]);

  useEffect(() => {
    fetchLog();
  }, [fetchLog]);

  const setPage = useCallback((page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  }, []);

  const setActionFilter = useCallback((action: AuditAction | undefined) => {
    setFilters((prev) => ({ ...prev, action, page: 1 }));
  }, []);

  const setDateRange = useCallback((startDate?: string, endDate?: string) => {
    setFilters((prev) => ({ ...prev, startDate, endDate, page: 1 }));
  }, []);

  return {
    ...state,
    filters,
    setPage,
    setActionFilter,
    setDateRange,
    refetch: fetchLog,
  };
}
