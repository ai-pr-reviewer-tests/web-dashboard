import { describe, it, expect } from 'vitest';
import { isValidEmail, isValidPassword, sanitizeInput, isValidCurrency } from '../src/utils/validators';

describe('isValidEmail', () => {
  it('validates correct emails', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('name+tag@domain.org')).toBe(true);
  });

  it('rejects invalid emails', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);
  });
});

describe('isValidPassword', () => {
  it('validates strong passwords', () => {
    const result = isValidPassword('MyP@ssw0rd!');
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects weak passwords', () => {
    const result = isValidPassword('short');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe('sanitizeInput', () => {
  it('escapes HTML entities', () => {
    expect(sanitizeInput('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );
  });

  it('handles clean input', () => {
    expect(sanitizeInput('Hello World')).toBe('Hello World');
  });
});

describe('isValidCurrency', () => {
  it('validates proper currency amounts', () => {
    expect(isValidCurrency(10.99)).toBe(true);
    expect(isValidCurrency(0)).toBe(true);
  });

  it('rejects invalid amounts', () => {
    expect(isValidCurrency(-5)).toBe(false);
    expect(isValidCurrency(Infinity)).toBe(false);
  });
});
