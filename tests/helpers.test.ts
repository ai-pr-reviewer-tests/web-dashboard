import { describe, it, expect } from 'vitest';
import { classNames, getStatusColor, groupBy } from '../src/utils/helpers';

describe('classNames', () => {
  it('joins class names', () => {
    expect(classNames('a', 'b', 'c')).toBe('a b c');
  });

  it('filters falsy values', () => {
    expect(classNames('a', false, null, undefined, 'b')).toBe('a b');
  });
});

describe('getStatusColor', () => {
  it('returns correct colors', () => {
    expect(getStatusColor('completed')).toBe('#10b981');
    expect(getStatusColor('failed')).toBe('#ef4444');
    expect(getStatusColor('pending')).toBe('#f59e0b');
    expect(getStatusColor('refunded')).toBe('#6b7280');
  });
});

describe('groupBy', () => {
  it('groups items by key', () => {
    const items = [
      { name: 'Alice', role: 'admin' },
      { name: 'Bob', role: 'user' },
      { name: 'Charlie', role: 'admin' },
    ];
    const grouped = groupBy(items, (i) => i.role);
    expect(grouped['admin']).toHaveLength(2);
    expect(grouped['user']).toHaveLength(1);
  });
});
