import { describe, it, expect } from 'vitest';
import type { AuditAction, AuditLogEntry } from '../src/types/audit';
import { AUDIT_ACTION_LABELS } from '../src/types/audit';

describe('Audit log types', () => {
  it('should have labels for all audit actions', () => {
    const allActions: AuditAction[] = [
      'login',
      'logout',
      'password_change',
      'payment_created',
      'payment_refunded',
      'settings_updated',
      'user_created',
      'user_deactivated',
      'role_changed',
      'api_key_generated',
      'export_requested',
    ];

    allActions.forEach((action) => {
      expect(AUDIT_ACTION_LABELS[action]).toBeDefined();
      expect(typeof AUDIT_ACTION_LABELS[action]).toBe('string');
    });
  });

  it('should define correct entry structure', () => {
    const entry: AuditLogEntry = {
      id: 'evt_abc123',
      userId: 'usr_456',
      action: 'login',
      resource: 'session',
      resourceId: 'sess_789',
      details: { method: 'password' },
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0',
      timestamp: '2024-01-15T10:30:00Z',
    };

    expect(entry.id).toBe('evt_abc123');
    expect(entry.action).toBe('login');
    expect(entry.details).toHaveProperty('method');
  });
});

describe('Audit log filtering', () => {
  const sampleEntries: AuditLogEntry[] = [
    {
      id: '1',
      userId: 'usr_1',
      action: 'login',
      resource: 'session',
      resourceId: 's1',
      details: {},
      ipAddress: '10.0.0.1',
      userAgent: 'Chrome',
      timestamp: '2024-01-15T10:00:00Z',
    },
    {
      id: '2',
      userId: 'usr_1',
      action: 'payment_created',
      resource: 'payment',
      resourceId: 'pay_1',
      details: { amount: 1000 },
      ipAddress: '10.0.0.1',
      userAgent: 'Chrome',
      timestamp: '2024-01-15T11:00:00Z',
    },
    {
      id: '3',
      userId: 'usr_1',
      action: 'settings_updated',
      resource: 'settings',
      resourceId: '',
      details: { changed: ['theme'] },
      ipAddress: '10.0.0.1',
      userAgent: 'Chrome',
      timestamp: '2024-01-15T12:00:00Z',
    },
  ];

  it('should filter entries by action', () => {
    const filtered = sampleEntries.filter((e) => e.action === 'login');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('1');
  });

  it('should sort entries by timestamp', () => {
    const sorted = [...sampleEntries].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    expect(sorted[0].id).toBe('3');
    expect(sorted[2].id).toBe('1');
  });
});
