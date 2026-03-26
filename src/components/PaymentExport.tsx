import React, { useState, useCallback } from 'react';
import { useApi } from '../hooks/useApi';
import { paymentsApi } from '../api/endpoints';
import { exportToCsv, CsvColumn } from '../utils/csvExport';
import { formatCurrency, formatDate } from '../utils/formatters';
import { PermissionGuard } from '../auth/PermissionGuard';
import type { Payment } from '../types';

/** Column definitions for payment CSV export */
const PAYMENT_CSV_COLUMNS: CsvColumn<Payment>[] = [
  {
    header: 'Payment ID',
    accessor: (row) => row.id,
  },
  {
    header: 'Date',
    accessor: (row) => row.createdAt,
    format: (val) => (val ? formatDate(String(val), 'yyyy-MM-dd HH:mm:ss') : ''),
  },
  {
    header: 'Amount',
    accessor: (row) => row.amount,
    format: (val) => (typeof val === 'number' ? val.toFixed(2) : ''),
  },
  {
    header: 'Currency',
    accessor: (row) => row.currency,
  },
  {
    header: 'Status',
    accessor: (row) => row.status,
  },
  {
    header: 'Payment Method',
    accessor: (row) => row.method.replace('_', ' '),
  },
  {
    header: 'Description',
    accessor: (row) => row.description,
  },
  {
    header: 'Processed At',
    accessor: (row) => row.processedAt,
    format: (val) => (val ? formatDate(String(val), 'yyyy-MM-dd HH:mm:ss') : 'Pending'),
  },
];

interface DateRange {
  startDate: string;
  endDate: string;
}

function getDefaultDateRange(): DateRange {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  return {
    startDate: thirtyDaysAgo.toISOString().split('T')[0],
    endDate: now.toISOString().split('T')[0],
  };
}

export function PaymentExport() {
  const [dateRange, setDateRange] = useState<DateRange>(getDefaultDateRange);
  const [statusFilter, setStatusFilter] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportCount, setExportCount] = useState<number | null>(null);

  const { data: previewPayments, isLoading } = useApi<Payment[]>(
    () => paymentsApi.list(1, 5, statusFilter || undefined),
    [statusFilter]
  );

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    setExportCount(null);

    try {
      // Fetch all payments matching the filters for export
      const allPages: Payment[] = [];
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const response = await paymentsApi.list(page, 100, statusFilter || undefined);
        const payments = response.data;
        if (Array.isArray(payments)) {
          allPages.push(...payments);
        }
        hasMore = Array.isArray(payments) && payments.length === 100;
        page++;

        // Safety limit to prevent runaway pagination
        if (page > 50) break;
      }

      const filename = `payments-export-${dateRange.startDate}-to-${dateRange.endDate}`;

      exportToCsv(allPages, PAYMENT_CSV_COLUMNS, {
        filename,
        includeBom: true,
      });

      setExportCount(allPages.length);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  }, [dateRange, statusFilter]);

  return (
    <PermissionGuard
      requiredRoles={['admin', 'manager']}
      fallback={
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">
            You need admin or manager permissions to export payment data.
          </p>
        </div>
      }
    >
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Export Payments</h1>
          <p className="text-sm text-gray-500 mt-1">
            Download payment data as a CSV file for reporting and analysis.
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <h2 className="text-lg font-medium mb-4">Export Options</h2>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={dateRange.startDate}
                onChange={(e) =>
                  setDateRange((prev) => ({ ...prev, startDate: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={dateRange.endDate}
                onChange={(e) =>
                  setDateRange((prev) => ({ ...prev, endDate: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <h2 className="text-lg font-medium mb-4">Preview</h2>
          {isLoading ? (
            <div className="text-center py-4 text-gray-500">Loading preview...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {PAYMENT_CSV_COLUMNS.slice(0, 5).map((col) => (
                      <th
                        key={col.header}
                        className="px-3 py-2 text-left font-medium text-gray-600"
                      >
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewPayments?.slice(0, 5).map((payment) => (
                    <tr key={payment.id} className="border-b">
                      <td className="px-3 py-2 font-mono text-xs">
                        {payment.id.slice(0, 12)}...
                      </td>
                      <td className="px-3 py-2">{formatDate(payment.createdAt)}</td>
                      <td className="px-3 py-2">
                        {formatCurrency(payment.amount, payment.currency)}
                      </td>
                      <td className="px-3 py-2">{payment.currency.toUpperCase()}</td>
                      <td className="px-3 py-2 capitalize">{payment.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-gray-400 mt-2">
                Showing first 5 records. Full export will include all matching records.
              </p>
            </div>
          )}
        </div>

        {/* Export Button */}
        <div className="flex items-center justify-between">
          <div>
            {exportCount !== null && (
              <p className="text-sm text-green-600">
                Successfully exported {exportCount.toLocaleString()} records.
              </p>
            )}
          </div>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {isExporting ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                <span>Download CSV</span>
              </>
            )}
          </button>
        </div>
      </div>
    </PermissionGuard>
  );
}
