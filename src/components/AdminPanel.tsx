import React, { useState, useEffect } from 'react';
import { useDashboardData } from '../contexts/DashboardDataContext';
import { formatCurrency, formatDate } from '../utils/formatters';
import type { User, UserRole } from '../types';

const ADMIN_ROLES: UserRole[] = ['admin'];
const MANAGER_ROLES: UserRole[] = ['admin', 'manager'];

interface RoleGateProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

function RoleGate({ allowedRoles, children, fallback = null }: RoleGateProps) {
  const { getCurrentUser } = useDashboardData();
  const user = getCurrentUser();

  if (!user || !allowedRoles.includes(user.role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

interface SystemHealthMetric {
  name: string;
  value: string;
  status: 'healthy' | 'degraded' | 'critical';
}

function computeSystemHealth(
  activeUsers: number,
  errorRate: number
): SystemHealthMetric[] {
  const metrics: SystemHealthMetric[] = [];

  metrics.push({
    name: 'Active Users',
    value: activeUsers.toLocaleString(),
    status: activeUsers > 0 ? 'healthy' : 'degraded',
  });

  metrics.push({
    name: 'Error Rate',
    value: `${errorRate.toFixed(2)}%`,
    status: errorRate < 1 ? 'healthy' : errorRate < 5 ? 'degraded' : 'critical',
  });

  metrics.push({
    name: 'API Latency',
    value: `${Math.round(120 + errorRate * 10)}ms`,
    status: errorRate < 2 ? 'healthy' : 'degraded',
  });

  return metrics;
}

function UserRoleManager() {
  const { getUserList, invalidate } = useDashboardData();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserList()
      .then(setUsers)
      .finally(() => setLoading(false));
  }, [getUserList]);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      await fetch(`/api/users/${userId}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      invalidate('userList');
    } catch (err) {
      console.error('Failed to update role:', err);
    }
  };

  if (loading) {
    return <div className="text-gray-500 py-4">Loading users...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-4 py-3 border-b">
        <h3 className="font-medium text-gray-900">User Role Management</h3>
      </div>
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">
              Name
            </th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">
              Email
            </th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">
              Current Role
            </th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b">
              <td className="px-4 py-2 text-sm">{user.name}</td>
              <td className="px-4 py-2 text-sm text-gray-600">{user.email}</td>
              <td className="px-4 py-2">
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                  {user.role}
                </span>
              </td>
              <td className="px-4 py-2">
                <select
                  value={user.role}
                  onChange={(e) =>
                    handleRoleChange(user.id, e.target.value as UserRole)
                  }
                  className="text-sm border rounded px-2 py-1"
                >
                  <option value="viewer">Viewer</option>
                  <option value="analyst">Analyst</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RevenueOverview() {
  const { getCurrentUser, data } = useDashboardData();
  const user = getCurrentUser();

  if (!user) return null;

  const canViewFinancials = ['admin', 'manager'].includes(user.role);
  if (!canViewFinancials) return null;

  const metrics = data.metrics;
  if (!metrics) return null;

  const projectedRevenue = metrics.totalRevenue * (1 + metrics.revenueChange / 100);

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="font-medium text-gray-900 mb-3">Revenue Overview</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-gray-500">Current Revenue</p>
          <p className="text-lg font-bold">{formatCurrency(metrics.totalRevenue)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Projected (next month)</p>
          <p className="text-lg font-bold">{formatCurrency(projectedRevenue)}</p>
        </div>
      </div>
    </div>
  );
}

export function AdminPanel() {
  const { getCurrentUser } = useDashboardData();
  const user = getCurrentUser();

  const healthMetrics = computeSystemHealth(
    user ? 150 : 0,
    1.2
  );

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900">Administration</h2>

      <RevenueOverview />

      <RoleGate allowedRoles={MANAGER_ROLES}>
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="font-medium text-gray-900 mb-3">System Health</h3>
          <div className="grid grid-cols-3 gap-4">
            {healthMetrics.map((metric) => (
              <div key={metric.name} className="text-center">
                <div
                  className={`inline-flex items-center justify-center w-3 h-3 rounded-full mb-1 ${
                    metric.status === 'healthy'
                      ? 'bg-green-400'
                      : metric.status === 'degraded'
                        ? 'bg-yellow-400'
                        : 'bg-red-400'
                  }`}
                />
                <p className="text-sm font-medium">{metric.value}</p>
                <p className="text-xs text-gray-500">{metric.name}</p>
              </div>
            ))}
          </div>
        </div>
      </RoleGate>

      <RoleGate allowedRoles={ADMIN_ROLES}>
        <UserRoleManager />
      </RoleGate>

      <RoleGate
        allowedRoles={ADMIN_ROLES}
        fallback={
          <div className="bg-gray-50 rounded-lg p-4 text-center text-gray-500 text-sm">
            You don't have permission to view advanced settings.
          </div>
        }
      >
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="font-medium text-gray-900 mb-3">Danger Zone</h3>
          <div className="space-y-2">
            <button className="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm hover:bg-red-100 transition-colors">
              Reset All Caches
            </button>
            <p className="text-xs text-gray-500">
              Clears all cached data across the application and forces a fresh reload.
            </p>
          </div>
        </div>
      </RoleGate>
    </div>
  );
}
