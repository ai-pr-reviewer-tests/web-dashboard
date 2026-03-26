export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export type NotificationType =
  | 'payment_received'
  | 'payment_failed'
  | 'user_signup'
  | 'system_alert'
  | 'report_ready';

export interface NotificationPreferences {
  enabled: boolean;
  soundEnabled: boolean;
  desktopEnabled: boolean;
  types: Record<NotificationType, boolean>;
}

export interface WebSocketMessage<T = unknown> {
  event: string;
  data: T;
  timestamp: string;
}

export interface NotificationStats {
  total: number;
  unread: number;
}
