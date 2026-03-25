import React from 'react';
import { useApi } from '../hooks/useApi';
import { dashboardApi } from '../api/endpoints';
import { formatCurrency, formatNumber, formatPercentage } from '../utils/formatters';
import type { DashboardMetrics } from '../types';

/**
 * Props for the MetricCard component.
 * @property title - The metric label displayed above the value
 * @property value - The formatted metric value (pre-formatted string)
 * @property change - Optional change indicator text (e.g., "+12.5%")
 * @property changeType - Controls the color of the change indicator
 */
interface MetricCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
}

function MetricCard({ title, value, change, changeType = 'neutral' }: MetricCardProps) {
  const changeColor =
    changeType === 'positive'
      ? 'text-green-600'
      : changeType === 'negative'
        ? 'text-red-600'
        : 'text-gray-500';

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-sm font-medium text-gray-500">{title}</h3>
      <p className="text-2xl font-bold mt-2">{value}</p>
      {change && (
        <p className={`text-sm mt-1 ${changeColor}`}>{change} vs last month</p>
      )}
    </div>
  );
}

/**
 * Dashboard page component.
 *
 * Displays key business metrics in a responsive grid layout.
 * Fetches data from the dashboard metrics API endpoint and shows
 * loading skeletons while data is being fetched.
 *
 * @example
 * ```tsx
 * <Route path="/dashboard" element={<Dashboard />} />
 * ```
 */
export function Dashboard() {
  const { data: metrics, isLoading, error } = useApi<DashboardMetrics>(
    () => dashboardApi.getMetrics(),
    []
  );

  if (isLoading) {
    return (
      <div className="animate-pulse grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-gray-200 rounded-lg h-32" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Failed to load dashboard metrics: {error.message}</p>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Revenue"
          value={formatCurrency(metrics.totalRevenue)}
          change={formatPercentage(metrics.revenueChange)}
          changeType={metrics.revenueChange >= 0 ? 'positive' : 'negative'}
        />
        <MetricCard
          title="Active Users"
          value={formatNumber(metrics.activeUsers)}
          change={formatPercentage(metrics.userChange)}
          changeType={metrics.userChange >= 0 ? 'positive' : 'negative'}
        />
        <MetricCard
          title="Conversion Rate"
          value={`${metrics.conversionRate.toFixed(1)}%`}
        />
        <MetricCard
          title="Avg Order Value"
          value={formatCurrency(metrics.avgOrderValue)}
        />
      </div>
    </div>
  );
}
