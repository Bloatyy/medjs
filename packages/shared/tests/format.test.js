import { describe, expect, it } from 'vitest';
import { formatCompactNumber, formatCurrency, formatUptime } from '../src/utils/format.js';

describe('formatCurrency', () => {
  it('formats an amount in Indian Rupees', () => {
    expect(formatCurrency(499)).toContain('499');
  });

  it('returns a dash for non finite values', () => {
    expect(formatCurrency(Number.NaN)).toBe('—');
  });
});

describe('formatCompactNumber', () => {
  it('compacts large numbers', () => {
    expect(formatCompactNumber(120000)).toMatch(/120|L/);
  });
});

describe('formatUptime', () => {
  it('formats hours, minutes and seconds', () => {
    expect(formatUptime(3661)).toBe('1h 1m 1s');
  });

  it('falls back to zero seconds for invalid input', () => {
    expect(formatUptime(-1)).toBe('0s');
  });
});
