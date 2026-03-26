import React from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { Dashboard } from './components/Dashboard';
import { UserList } from './components/UserList';
import { PaymentTable } from './components/PaymentTable';
import { Settings } from './components/Settings';
import { NotificationBell } from './components/NotificationBell';
import { useNotifications } from './hooks/useNotifications';

function NavItem({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `block px-4 py-2 rounded-lg text-sm ${
          isActive ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-600 hover:bg-gray-100'
        }`
      }
    >
      {children}
    </NavLink>
  );
}

function AppLayout() {
  const {
    notifications,
    stats,
    isConnected,
    markAsRead,
    markAllAsRead,
    dismissNotification,
  } = useNotifications();

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-8">
            <span className="text-lg font-bold text-blue-600">Dashboard</span>
            <div className="flex gap-2">
              <NavItem to="/dashboard">Overview</NavItem>
              <NavItem to="/users">Users</NavItem>
              <NavItem to="/payments">Payments</NavItem>
              <NavItem to="/settings">Settings</NavItem>
            </div>
          </div>
          <NotificationBell
            notifications={notifications}
            unreadCount={stats.unread}
            isConnected={isConnected}
            onMarkAsRead={markAsRead}
            onMarkAllAsRead={markAllAsRead}
            onDismiss={dismissNotification}
          />
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/users" element={<UserList />} />
          <Route path="/payments" element={<PaymentTable />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}
