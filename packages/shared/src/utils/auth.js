import { PASSWORD_POLICY, USER_ROLES } from '../constants/auth.js';

/**
 * True when the role is allowed to review prescriptions.
 *
 * Only a pharmacist may approve or reject a prescription. An administrator
 * manages the accounts and the platform and is never treated as a
 * pharmacist, so the rule lives in the shared vocabulary and both the API
 * and the front ends read the same answer.
 */
export function canReviewPrescriptions(role) {
  return role === USER_ROLES.PHARMACIST;
}

/**
 * Normalises an email address for storage and lookup.
 *
 * The same normalisation is applied by the API, by the schema and by the
 * unique index, so `Ada@Example.COM` and `ada@example.com` are the same
 * account everywhere.
 */
export function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

/**
 * Returns the UTF-8 byte length of a string.
 *
 * The count is computed by hand so the shared package stays usable in the
 * browser, in Node and in every bundler without a platform specific API.
 */
export function utf8ByteLength(value) {
  let bytes = 0;

  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;

    if (codePoint < 0x80) {
      bytes += 1;
    } else if (codePoint < 0x800) {
      bytes += 2;
    } else if (codePoint < 0x10000) {
      bytes += 3;
    } else {
      bytes += 4;
    }
  }

  return bytes;
}

/** Pragmatic phone check: digits, optional leading +, spaces and dashes. */
export function isValidPhone(value) {
  return /^\+?[0-9][0-9\s-]{5,18}$/.test(value.trim());
}

/**
 * Checks a password against the shared policy.
 *
 * The same rules run in the browser (for instant feedback) and in the API
 * (which is the authority) so a form never promises something the server
 * would reject.
 */
export function checkPasswordStrength(password) {
  const issues = [];

  if (password.length < PASSWORD_POLICY.MIN_LENGTH) {
    issues.push('Use at least ' + PASSWORD_POLICY.MIN_LENGTH + ' characters.');
  }

  if (utf8ByteLength(password) > PASSWORD_POLICY.MAX_LENGTH) {
    issues.push(
      'Use at most ' + PASSWORD_POLICY.MAX_LENGTH + ' bytes (longer passwords are refused).',
    );
  }

  const letters = password.match(/[A-Za-z]/g)?.length ?? 0;

  if (letters < PASSWORD_POLICY.MIN_LETTERS) {
    issues.push('Add at least one letter.');
  }

  const digits = password.match(/[0-9]/g)?.length ?? 0;

  if (digits < PASSWORD_POLICY.MIN_DIGITS) {
    issues.push('Add at least one number.');
  }

  return { valid: issues.length === 0, issues };
}
