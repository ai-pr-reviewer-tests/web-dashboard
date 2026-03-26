import { apiClient } from './client';
import type { AuditLogResponse, AuditLogFilters } from '../types/audit';

export const auditApi = {
  /**
   * Fetch audit log entries for a specific user.
   * The endpoint returns paginated results sorted by timestamp descending.
   */
  getUserAuditLog: (userId: string, filters: AuditLogFilters) =>
    apiClient.get<AuditLogResponse>(`/users/${userId}/audit-log`, {
      params: {
        action: filters.action,
        start_date: filters.startDate,
        end_date: filters.endDate,
        page: filters.page,
        per_page: filters.perPage,
      },
    }),

  /**
   * Fetch the full audit log (all users). Requires admin role.
   */
  getFullAuditLog: (filters: AuditLogFilters) =>
    apiClient.get<AuditLogResponse>('/admin/audit-log', {
      params: {
        action: filters.action,
        start_date: filters.startDate,
        end_date: filters.endDate,
        page: filters.page,
        per_page: filters.perPage,
      },
    }),
};
