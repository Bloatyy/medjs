import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';

import { User } from '../src/models/User.js';

const VALID_USER = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  passwordHash: '$2b$10$abcdefghijklmnopqrstuv',
  phone: '+91 80000 00000',
  role: 'customer',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

/** Runs the document validation and returns the paths that failed. */
async function validationErrors(overrides = {}) {
  const user = new User({ ...VALID_USER, ...overrides });

  try {
    await user.validate();
    return [];
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return Object.keys(error.errors);
    }

    throw error;
  }
}

describe('User model validation', () => {
  it('accepts a complete user', async () => {
    expect(await validationErrors()).toEqual([]);
  });

  it('requires a name, an email address and a password hash', async () => {
    const errors = await validationErrors({ name: '', email: '', passwordHash: '' });

    expect(errors).toContain('name');
    expect(errors).toContain('email');
    expect(errors).toContain('passwordHash');
  });

  it('rejects a malformed email address', async () => {
    expect(await validationErrors({ email: 'not-an-email' })).toContain('email');
  });

  it('rejects a role outside the controlled set', async () => {
    const user = new User({ ...VALID_USER, role: 'superuser' });

    try {
      await user.validate();
      expect.unreachable('the validation should have failed');
    } catch (error) {
      expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
      expect(Object.keys((error).errors)).toContain('role');
    }
  });

  it('rejects a malformed phone number', async () => {
    expect(await validationErrors({ phone: 'call me' })).toContain('phone');
  });

  it('accepts a user without a phone number', async () => {
    expect(await validationErrors({ phone: undefined })).toEqual([]);
  });

  it('normalises the email address to lower case', () => {
    const user = new User({ ...VALID_USER, email: 'Ada@Example.COM' });

    expect(user.email).toBe('ada@example.com');
  });

  it('defaults to the customer role and to an active account', () => {
    const user = new User({ name: 'Ada', email: 'ada@example.com', passwordHash: 'hash' });

    expect(user.role).toBe('customer');
    expect(user.isActive).toBe(true);
  });

  it('enforces a unique email address through a database index', () => {
    const emailIndex = User.schema.indexes().find(
      ([fields]) => Object.keys(fields).length === 1 && 'email' in fields,
    );

    expect(emailIndex).toBeDefined();
    expect(emailIndex?.[1]?.unique).toBe(true);
  });

  it('keeps the password hash out of every default query', () => {
    expect(User.schema.path('passwordHash')?.options?.select).toBe(false);
  });
});
