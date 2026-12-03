import { describe, expect, it } from 'vitest';
import {
  isMongoConnectionString,
  isNonEmptyString,
  isValidEmail,
} from '../src/utils/validation.js';

describe('validation helpers', () => {
  it('detects non empty strings', () => {
    expect(isNonEmptyString('medicare')).toBe(true);
    expect(isNonEmptyString('   ')).toBe(false);
    expect(isNonEmptyString(42)).toBe(false);
  });

  it('validates email addresses', () => {
    expect(isValidEmail('care@medicareplus.example')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
  });

  it('validates mongo connection strings', () => {
    expect(isMongoConnectionString('mongodb://127.0.0.1:27017/db')).toBe(true);
    expect(isMongoConnectionString('mongodb+srv://user:pass@cluster/db')).toBe(true);
    expect(isMongoConnectionString('postgres://127.0.0.1/db')).toBe(false);
  });
});
