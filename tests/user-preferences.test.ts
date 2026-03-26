import { describe, it, expect, beforeEach, vi } from 'vitest';

interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  tableDensity: 'compact' | 'normal' | 'comfortable';
  pageSize: number;
  sidebarCollapsed: boolean;
  dateFormat: string;
  currency: string;
  showWelcomeBanner: boolean;
  defaultDashboardView: 'overview' | 'analytics' | 'reports';
}

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  tableDensity: 'normal',
  pageSize: 20,
  sidebarCollapsed: false,
  dateFormat: 'MMM dd, yyyy',
  currency: 'USD',
  showWelcomeBanner: true,
  defaultDashboardView: 'overview',
};

function mergePreferences(
  defaults: UserPreferences,
  stored: Record<string, unknown>
): UserPreferences {
  return { ...defaults, ...stored } as UserPreferences;
}

describe('preference merging', () => {
  it('returns defaults when stored is empty', () => {
    const result = mergePreferences(DEFAULT_PREFERENCES, {});
    expect(result).toEqual(DEFAULT_PREFERENCES);
  });

  it('overrides specific fields from stored', () => {
    const stored = { theme: 'dark', pageSize: 50 };
    const result = mergePreferences(DEFAULT_PREFERENCES, stored);
    expect(result.theme).toBe('dark');
    expect(result.pageSize).toBe(50);
    expect(result.currency).toBe('USD');
  });

  it('preserves all default keys', () => {
    const stored = { theme: 'light' };
    const result = mergePreferences(DEFAULT_PREFERENCES, stored);
    expect(Object.keys(result)).toEqual(Object.keys(DEFAULT_PREFERENCES));
  });

  it('handles extra unknown fields gracefully', () => {
    const stored = { theme: 'dark', unknownField: 'value' };
    const result = mergePreferences(DEFAULT_PREFERENCES, stored);
    expect(result.theme).toBe('dark');
    expect((result as Record<string, unknown>)['unknownField']).toBe('value');
  });
});

describe('preference update', () => {
  it('updates a single preference key', () => {
    const prefs = { ...DEFAULT_PREFERENCES };
    const updated = { ...prefs, theme: 'dark' as const };
    expect(updated.theme).toBe('dark');
    expect(updated.pageSize).toBe(20);
  });

  it('updates multiple preferences at once', () => {
    const prefs = { ...DEFAULT_PREFERENCES };
    const updates = { theme: 'light' as const, pageSize: 50, currency: 'EUR' };
    const updated = { ...prefs, ...updates };
    expect(updated.theme).toBe('light');
    expect(updated.pageSize).toBe(50);
    expect(updated.currency).toBe('EUR');
  });
});

describe('preference reset', () => {
  it('restores all defaults', () => {
    const modified = {
      ...DEFAULT_PREFERENCES,
      theme: 'dark' as const,
      pageSize: 100,
      sidebarCollapsed: true,
    };
    const reset = { ...DEFAULT_PREFERENCES };
    expect(reset).toEqual(DEFAULT_PREFERENCES);
    expect(reset.theme).toBe('system');
  });
});

describe('pagination calculation', () => {
  function computePagination(total: number, pageSize: number, currentPage: number) {
    const totalPages = Math.ceil(total / pageSize);
    const start = (currentPage - 1) * pageSize + 1;
    const end = Math.min(currentPage * pageSize, total);
    return { totalPages, start, end };
  }

  it('computes correct pages for even division', () => {
    const result = computePagination(100, 20, 1);
    expect(result.totalPages).toBe(5);
    expect(result.start).toBe(1);
    expect(result.end).toBe(20);
  });

  it('computes correct pages for uneven division', () => {
    const result = computePagination(55, 20, 3);
    expect(result.totalPages).toBe(3);
    expect(result.start).toBe(41);
    expect(result.end).toBe(55);
  });

  it('handles single page', () => {
    const result = computePagination(5, 20, 1);
    expect(result.totalPages).toBe(1);
    expect(result.start).toBe(1);
    expect(result.end).toBe(5);
  });

  it('handles page size of 50', () => {
    const result = computePagination(200, 50, 2);
    expect(result.totalPages).toBe(4);
    expect(result.start).toBe(51);
    expect(result.end).toBe(100);
  });
});

describe('density classes', () => {
  const densityMap: Record<string, string> = {
    compact: 'px-3 py-1.5 text-xs',
    normal: 'px-4 py-3 text-sm',
    comfortable: 'px-5 py-4 text-sm',
  };

  it('returns correct classes for each density', () => {
    expect(densityMap['compact']).toContain('text-xs');
    expect(densityMap['normal']).toContain('py-3');
    expect(densityMap['comfortable']).toContain('py-4');
  });
});
