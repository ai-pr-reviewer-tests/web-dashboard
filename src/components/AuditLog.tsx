import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuditLog } from '../hooks/useAuditLog';
import { useAuthContext } from '../auth/AuthContext';
import { PermissionGuard } from '../auth/PermissionGuard';
import { formatDate, formatRelativeTime } from '../utils/formatters';
import type { AuditAction, AuditLogEntry } from '../types/audit';
import { AUDIT_ACTION_LABELS } from '../types/audit';

const ACTION_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All Actions' },
  { value: 'login', label: 'Login' },
  { value: 'logout', label: 'Logout' },
  { value: 'password_change', label: 'Password Change' },
  { value: 'payment_created', label: 'Payment Created' },
  { value: 'payment_refunded', label: 'Payment Refunded' },
  { value: 'settings_updated', label: 'Settings Updated' },
  { value: 'user_created', label: 'User Created' },
  { value: 'user_deactivated', label: 'User Deactivated' },
  { value: 'role_changed', label: 'Role Changed' },
  { value: 'api_key_generated', label: 'API Key Generated' },
  { value: 'export_requested', label: 'Export Requested' },
];

function getActionBadgeColor(action: AuditAction): string {
  const colorMap: Partial<Record<AuditAction, string>> = {
    login: '#10b981',
    logout: '#6b7280',
    password_change: '#f59e0b',
    payment_created: '#3b82f6',
    payment_refunded: '#8b5cf6',
    settings_updated: '#6b7280',
    user_created: '#10b981',
    user_deactivated: '#ef4444',
    role_changed: '#f59e0b',
    api_key_generated: '#3b82f6',
    export_requested: '#6b7280',
  };
  return colorMap[action] || '#6b7280';
}

function AuditLogEntryRow({ entry }: { entry: AuditLogEntry }) {
  const [expanded, setExpanded] = useState(false);
  const badgeColor = getActionBadgeColor(entry.action);

  return (
    <div className="border-b last:border-b-0">
      <div
        className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center space-x-3">
          <span
            className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
            style={{
              backgroundColor: `${badgeColor}20`,
              color: badgeColor,
            }}
          >
            {AUDIT_ACTION_LABELS[entry.action]}
          </span>
          <span className="text-sm text-gray-700">
            {entry.resource} {entry.resourceId ? `#${entry.resourceId.slice(0, 8)}` : ''}
          </span>
        </div>

        <div className="flex items-center space-x-4">
          <span className="text-xs text-gray-500" title={formatDate(entry.timestamp)}>
            {formatRelativeTime(entry.timestamp)}
          </span>
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform ${
              expanded ? 'rotate-180' : ''
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-3 bg-gray-50">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">IP Address:</span>{' '}
              <span className="font-mono text-gray-700">{entry.ipAddress}</span>
            </div>
            <div>
              <span className="text-gray-500">Timestamp:</span>{' '}
              <span className="text-gray-700">{formatDate(entry.timestamp, 'PPpp')}</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">User Agent:</span>{' '}
              <span className="text-gray-600 text-xs">{entry.userAgent}</span>
            </div>
            {Object.keys(entry.details).length > 0 && (
              <div className="col-span-2">
                <span className="text-gray-500">Details:</span>
                <pre className="mt-1 p-2 bg-white rounded text-xs overflow-x-auto">
                  {JSON.stringify(entry.details, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AuditLog() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuthContext();

  const targetUserId = userId || user?.id || '';

  const {
    entries,
    total,
    totalPages,
    isLoading,
    error,
    filters,
    setPage,
    setActionFilter,
    setDateRange,
  } = useAuditLog(targetUserId);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Activity Log</h1>
          <p className="text-sm text-gray-500 mt-1">
            {total} total events
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <input
            type="date"
            className="border rounded-lg px-3 py-2 text-sm"
            value={filters.startDate || ''}
            onChange={(e) => setDateRange(e.target.value || undefined, filters.endDate)}
            placeholder="Start date"
          />
          <span className="text-gray-400">to</span>
          <input
            type="date"
            className="border rounded-lg px-3 py-2 text-sm"
            value={filters.endDate || ''}
            onChange={(e) => setDateRange(filters.startDate, e.target.value || undefined)}
            placeholder="End date"
          />
          <select
            value={filters.action || ''}
            onChange={(e) =>
              setActionFilter((e.target.value as AuditAction) || undefined)
            }
            className="border rounded-lg px-3 py-2 text-sm"
          >
            {ACTION_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="text-center py-12 text-gray-500">Loading audit log...</div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">Failed to load audit log: {error.message}</p>
        </div>
      )}

      {!isLoading && !error && (
        <>
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {entries.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                No activity found for the selected filters.
              </div>
            ) : (
              entries.map((entry) => (
                <AuditLogEntryRow key={entry.id} entry={entry} />
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-4">
              <button
                onClick={() => setPage(Math.max(1, filters.page - 1))}
                disabled={filters.page === 1}
                className="px-4 py-2 border rounded-lg text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {filters.page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, filters.page + 1))}
                disabled={filters.page === totalPages}
                className="px-4 py-2 border rounded-lg text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <PermissionGuard requiredRoles={['admin']}>
        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-medium text-blue-800 mb-2">Admin Actions</h3>
          <p className="text-sm text-blue-600 mb-3">
            As an admin, you can view audit logs for any user and export the full activity history.
          </p>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
            Export Full Audit Log
          </button>
        </div>
      </PermissionGuard>
    </div>
  );
}
