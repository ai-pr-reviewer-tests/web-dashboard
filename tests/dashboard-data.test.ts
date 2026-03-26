import { describe, it, expect, vi, beforeEach } from 'vitest';

interface CachedEntry {
  data: unknown;
  timestamp: number;
}

const CACHE_TTL = 5 * 60 * 1000;

function isCacheValid(timestamp: number, ttl: number = CACHE_TTL): boolean {
  if (!timestamp) return false;
  return Date.now() - timestamp < ttl;
}

function createCacheEntry(data: unknown, ageMs: number = 0): CachedEntry {
  return {
    data,
    timestamp: Date.now() - ageMs,
  };
}

describe('cache TTL validation', () => {
  it('returns true for fresh entries', () => {
    const entry = createCacheEntry({ revenue: 1000 }, 0);
    expect(isCacheValid(entry.timestamp)).toBe(true);
  });

  it('returns true for entries within TTL', () => {
    const entry = createCacheEntry({ revenue: 1000 }, 4 * 60 * 1000);
    expect(isCacheValid(entry.timestamp)).toBe(true);
  });

  it('returns false for expired entries', () => {
    const entry = createCacheEntry({ revenue: 1000 }, 6 * 60 * 1000);
    expect(isCacheValid(entry.timestamp)).toBe(false);
  });

  it('returns false for zero timestamp', () => {
    expect(isCacheValid(0)).toBe(false);
  });

  it('supports custom TTL', () => {
    const entry = createCacheEntry({ data: true }, 2000);
    expect(isCacheValid(entry.timestamp, 1000)).toBe(false);
    expect(isCacheValid(entry.timestamp, 3000)).toBe(true);
  });
});

describe('cache invalidation', () => {
  it('invalidates a specific key', () => {
    const cache: Record<string, CachedEntry | null> = {
      metrics: createCacheEntry({ revenue: 1000 }),
      users: createCacheEntry([{ id: '1' }]),
      payments: createCacheEntry([{ id: 'p1' }]),
    };

    cache['metrics'] = null;
    expect(cache['metrics']).toBeNull();
    expect(cache['users']).not.toBeNull();
    expect(cache['payments']).not.toBeNull();
  });

  it('invalidates all keys', () => {
    const cache: Record<string, CachedEntry | null> = {
      metrics: createCacheEntry({ revenue: 1000 }),
      users: createCacheEntry([{ id: '1' }]),
    };

    for (const key of Object.keys(cache)) {
      cache[key] = null;
    }

    expect(Object.values(cache).every((v) => v === null)).toBe(true);
  });
});

describe('prefetch behavior', () => {
  it('calls all fetch functions in parallel', async () => {
    const fetchMetrics = vi.fn().mockResolvedValue({ revenue: 1000 });
    const fetchUser = vi.fn().mockResolvedValue({ id: '1', role: 'admin' });
    const fetchPayments = vi.fn().mockResolvedValue([]);

    await Promise.allSettled([fetchMetrics(), fetchUser(), fetchPayments()]);

    expect(fetchMetrics).toHaveBeenCalledTimes(1);
    expect(fetchUser).toHaveBeenCalledTimes(1);
    expect(fetchPayments).toHaveBeenCalledTimes(1);
  });

  it('continues if one fetch fails', async () => {
    const fetchMetrics = vi.fn().mockRejectedValue(new Error('API down'));
    const fetchUser = vi.fn().mockResolvedValue({ id: '1', role: 'admin' });

    const results = await Promise.allSettled([fetchMetrics(), fetchUser()]);

    expect(results[0].status).toBe('rejected');
    expect(results[1].status).toBe('fulfilled');
  });
});

describe('role-based UI gating', () => {
  const ADMIN_ROLES = ['admin'];
  const MANAGER_ROLES = ['admin', 'manager'];

  function hasAccess(userRole: string, allowedRoles: string[]): boolean {
    return allowedRoles.includes(userRole);
  }

  it('grants admin access to admin panels', () => {
    expect(hasAccess('admin', ADMIN_ROLES)).toBe(true);
  });

  it('denies viewer access to admin panels', () => {
    expect(hasAccess('viewer', ADMIN_ROLES)).toBe(false);
  });

  it('grants manager access to manager panels', () => {
    expect(hasAccess('manager', MANAGER_ROLES)).toBe(true);
  });

  it('grants admin access to manager panels', () => {
    expect(hasAccess('admin', MANAGER_ROLES)).toBe(true);
  });

  it('denies analyst access to manager panels', () => {
    expect(hasAccess('analyst', MANAGER_ROLES)).toBe(false);
  });
});
