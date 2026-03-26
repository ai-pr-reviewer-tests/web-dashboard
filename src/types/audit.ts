export interface AuditLogEntry {
  id: string;
  userId: string;
  action: AuditAction;
  resource: string;
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
}

export type AuditAction =
  | 'login'
  | 'logout'
  | 'password_change'
  | 'payment_created'
  | 'payment_refunded'
  | 'settings_updated'
  | 'user_created'
  | 'user_deactivated'
  | 'role_changed'
  | 'api_key_generated'
  | 'export_requested';

export interface AuditLogFilters {
  action?: AuditAction;
  startDate?: string;
  endDate?: string;
  page: number;
  perPage: number;
}

export interface AuditLogResponse {
  entries: AuditLogEntry[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  login: 'Logged in',
  logout: 'Logged out',
  password_change: 'Changed password',
  payment_created: 'Created payment',
  payment_refunded: 'Refunded payment',
  settings_updated: 'Updated settings',
  user_created: 'Created user',
  user_deactivated: 'Deactivated user',
  role_changed: 'Changed user role',
  api_key_generated: 'Generated API key',
  export_requested: 'Requested data export',
};

export const AUDIT_ACTION_ICONS: Record<AuditAction, string> = {
  login: 'arrow-right-to-bracket',
  logout: 'arrow-right-from-bracket',
  password_change: 'key',
  payment_created: 'credit-card',
  payment_refunded: 'rotate-left',
  settings_updated: 'gear',
  user_created: 'user-plus',
  user_deactivated: 'user-minus',
  role_changed: 'shield',
  api_key_generated: 'lock',
  export_requested: 'download',
};
