import { describe, it, expect } from 'vitest';
import type { Notification, NotificationStats, NotificationType } from '../src/types/notifications';

function computeStats(notifications: Notification[]): NotificationStats {
  const unread = notifications.filter((n) => !n.read).length;
  return { total: notifications.length, unread };
}

function createNotification(overrides: Partial<Notification> = {}): Notification {
  return {
    id: `notif-${Math.random().toString(36).slice(2)}`,
    type: 'payment_received',
    title: 'Payment Received',
    message: 'You received a payment of $100.00',
    read: false,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function mergeNotifications(
  existing: Notification[],
  incoming: Notification[],
  maxSize: number
): Notification[] {
  const existingIds = new Set(existing.map((n) => n.id));
  const newOnes = incoming.filter((n) => !existingIds.has(n.id));
  return [...newOnes, ...existing].slice(0, maxSize);
}

describe('notification stats', () => {
  it('computes unread count correctly', () => {
    const notifications = [
      createNotification({ read: false }),
      createNotification({ read: true }),
      createNotification({ read: false }),
    ];
    const stats = computeStats(notifications);
    expect(stats.total).toBe(3);
    expect(stats.unread).toBe(2);
  });

  it('returns zero for empty list', () => {
    const stats = computeStats([]);
    expect(stats.total).toBe(0);
    expect(stats.unread).toBe(0);
  });

  it('handles all-read notifications', () => {
    const notifications = [
      createNotification({ read: true }),
      createNotification({ read: true }),
    ];
    const stats = computeStats(notifications);
    expect(stats.unread).toBe(0);
  });
});

describe('notification merging', () => {
  it('adds new notifications to the front', () => {
    const existing = [createNotification({ id: 'a', title: 'First' })];
    const incoming = [createNotification({ id: 'b', title: 'Second' })];

    const merged = mergeNotifications(existing, incoming, 100);
    expect(merged[0].id).toBe('b');
    expect(merged[1].id).toBe('a');
  });

  it('deduplicates by id', () => {
    const existing = [createNotification({ id: 'a' })];
    const incoming = [createNotification({ id: 'a', title: 'Updated' })];

    const merged = mergeNotifications(existing, incoming, 100);
    expect(merged.length).toBe(1);
    expect(merged[0].title).toBe('Payment Received');
  });

  it('respects max size limit', () => {
    const existing = Array.from({ length: 50 }, (_, i) =>
      createNotification({ id: `existing-${i}` })
    );
    const incoming = Array.from({ length: 60 }, (_, i) =>
      createNotification({ id: `new-${i}` })
    );

    const merged = mergeNotifications(existing, incoming, 100);
    expect(merged.length).toBe(100);
  });
});

describe('mark as read', () => {
  it('marks a single notification as read', () => {
    const notifications = [
      createNotification({ id: 'a', read: false }),
      createNotification({ id: 'b', read: false }),
    ];

    const updated = notifications.map((n) =>
      n.id === 'a' ? { ...n, read: true } : n
    );

    expect(updated[0].read).toBe(true);
    expect(updated[1].read).toBe(false);
  });

  it('marks all notifications as read', () => {
    const notifications = [
      createNotification({ read: false }),
      createNotification({ read: false }),
      createNotification({ read: false }),
    ];

    const updated = notifications.map((n) => ({ ...n, read: true }));
    expect(updated.every((n) => n.read)).toBe(true);
  });
});

describe('notification types', () => {
  const types: NotificationType[] = [
    'payment_received',
    'payment_failed',
    'user_signup',
    'system_alert',
    'report_ready',
  ];

  it.each(types)('creates notification with type %s', (type) => {
    const notification = createNotification({ type });
    expect(notification.type).toBe(type);
  });
});
