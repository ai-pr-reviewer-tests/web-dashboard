import { useState, useCallback, useMemo } from 'react';
import { useWebSocket } from './useWebSocket';
import { apiClient } from '../api/client';
import type { Notification, NotificationStats, WebSocketMessage } from '../types/notifications';

const WS_URL = import.meta.env.VITE_WS_URL || 'wss://api.dashboard.example.com/ws/notifications';
const MAX_NOTIFICATIONS = 100;

interface UseNotificationsReturn {
  notifications: Notification[];
  stats: NotificationStats;
  isConnected: boolean;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissNotification: (id: string) => void;
  clearAll: () => void;
}

export function useNotifications(): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const handleMessage = useCallback((message: WebSocketMessage) => {
    switch (message.event) {
      case 'notification': {
        const notification = message.data as Notification;
        setNotifications((prev) => {
          const exists = prev.some((n) => n.id === notification.id);
          if (exists) return prev;

          const updated = [notification, ...prev];
          if (updated.length > MAX_NOTIFICATIONS) {
            return updated.slice(0, MAX_NOTIFICATIONS);
          }
          return updated;
        });
        break;
      }
      case 'notification_read': {
        const { id } = message.data as { id: string };
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        );
        break;
      }
      case 'bulk_notifications': {
        const incoming = message.data as Notification[];
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((n) => n.id));
          const newOnes = incoming.filter((n) => !existingIds.has(n.id));
          return [...newOnes, ...prev].slice(0, MAX_NOTIFICATIONS);
        });
        break;
      }
    }
  }, []);

  const { isConnected } = useWebSocket({
    url: WS_URL,
    onMessage: handleMessage,
  });

  const stats = useMemo<NotificationStats>(() => {
    const unread = notifications.filter((n) => !n.read).length;
    return { total: notifications.length, unread };
  }, [notifications]);

  const markAsRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    await apiClient.post(`/notifications/${id}/read`);
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await apiClient.post('/notifications/read-all');
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    notifications,
    stats,
    isConnected,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearAll,
  };
}
