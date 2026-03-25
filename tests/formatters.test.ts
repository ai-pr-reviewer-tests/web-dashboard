import { describe, it, expect } from 'vitest';
import { formatCurrency, formatNumber, formatPercentage, truncateText } from '../src/utils/formatters';

describe('formatCurrency', () => {
  it('formats USD amounts correctly', () => {
    expect(formatCurrency(1234.56)).toBe('$1,234.56');
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCurrency(1000000)).toBe('$1,000,000.00');
  });

  it('formats other currencies', () => {
    expect(formatCurrency(1234.56, 'EUR')).toContain('1,234.56');
  });
});

describe('formatNumber', () => {
  it('formats large numbers with suffixes', () => {
    expect(formatNumber(1500000)).toBe('1.5M');
    expect(formatNumber(45000)).toBe('45.0K');
    expect(formatNumber(500)).toBe('500');
  });

  it('formats negative numbers', () => {
    expect(formatNumber(-1500000)).toBe('-1.5M');
  });
});

describe('formatPercentage', () => {
  it('adds sign and percent symbol', () => {
    expect(formatPercentage(12.5)).toBe('+12.5%');
    expect(formatPercentage(-3.2)).toBe('-3.2%');
    expect(formatPercentage(0)).toBe('+0.0%');
  });
});

describe('truncateText', () => {
  it('truncates long text', () => {
    expect(truncateText('Hello World', 8)).toBe('Hello...');
    expect(truncateText('Short', 10)).toBe('Short');
  });
});
