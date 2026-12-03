import { describe, expect, it } from 'vitest';

import { PASSWORD_POLICY } from '@medicare/shared';

import {
  getPasswordHashRounds,
  hashPassword,
  verifyPassword,
} from '../src/services/password.service.js';

const PASSWORD = 'correct horse 1234';

describe('password hashing', () => {
  it('never keeps the plaintext in the hash', async () => {
    const hash = await hashPassword(PASSWORD);

    expect(hash).not.toContain(PASSWORD);
    expect(hash).toMatch(/^\$2[aby]\$/);
  });

  it('verifies the correct password', async () => {
    const hash = await hashPassword(PASSWORD);

    await expect(verifyPassword(PASSWORD, hash)).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await hashPassword(PASSWORD);

    await expect(verifyPassword('wrong horse 1234', hash)).resolves.toBe(false);
  });

  it('salts every hash, so the same password hashes differently', async () => {
    const first = await hashPassword(PASSWORD);
    const second = await hashPassword(PASSWORD);

    expect(first).not.toBe(second);
    await expect(verifyPassword(PASSWORD, first)).resolves.toBe(true);
    await expect(verifyPassword(PASSWORD, second)).resolves.toBe(true);
  });

  it('refuses to hash a password that is longer than the bcrypt limit', async () => {
    const tooLong = 'a1' + 'x'.repeat(PASSWORD_POLICY.MAX_LENGTH);

    await expect(hashPassword(tooLong)).rejects.toThrow(/too long/i);
    await expect(verifyPassword(tooLong, 'hash')).rejects.toThrow(/too long/i);
  });

  it('treats a malformed hash as a failed verification', async () => {
    await expect(verifyPassword(PASSWORD, 'not-a-bcrypt-hash')).resolves.toBe(false);
  });

  it('uses the reduced cost factor of the test environment', () => {
    expect(getPasswordHashRounds()).toBe(10);
  });
});
