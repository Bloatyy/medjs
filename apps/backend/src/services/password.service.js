import bcrypt from 'bcrypt';

import { PASSWORD_POLICY } from '@medicare/shared';

import { getEnv } from '../config/env.js';

/** Cost factor used outside of the test suites. */
const PRODUCTION_ROUNDS = 12;

/** Lower cost factor used by the automated test suites. */
const TEST_ROUNDS = 10;

/** Returns the bcrypt cost factor of the current environment. */
export function getPasswordHashRounds() {
  return getEnv().NODE_ENV === 'test' ? TEST_ROUNDS : PRODUCTION_ROUNDS;
}

/**
 * Guards the bcrypt input limit.
 *
 * bcrypt only reads the first 72 bytes of a password. The API rejects longer
 * passwords during validation, so this check is the last line of defence
 * that makes a silent truncation impossible.
 */
function assertHashableLength(password) {
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_POLICY.MAX_LENGTH) {
    throw new Error('The password is too long to hash safely.');
  }
}

/**
 * Hashes a password with bcrypt.
 *
 * The plaintext is never stored and never logged.
 */
export async function hashPassword(password) {
  assertHashableLength(password);

  return bcrypt.hash(password, getPasswordHashRounds());
}

/**
 * Verifies a password against a stored hash.
 *
 * A malformed hash is treated as a failed verification instead of an error,
 * so a corrupted record can never authenticate anybody.
 */
export async function verifyPassword(password, passwordHash) {
  assertHashableLength(password);

  try {
    return await bcrypt.compare(password, passwordHash);
  } catch {
    return false;
  }
}
