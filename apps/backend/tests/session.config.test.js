import { describe, expect, it } from 'vitest';

import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from '@medicare/shared';

import {
  createCsrfToken,
  getClearedSessionCookieOptions,
  getCsrfCookieOptions,
  getSessionCookieOptions,
  getSessionTtlMs,
  isSecureCookie,
  safeCompare,
  verifyCsrfToken,
} from '../src/config/session.js';
import { parseEnv } from '../src/config/env.js';
import { parseCookieHeader } from '../src/utils/cookies.js';

describe('session cookie options', () => {
  it('marks the session cookie as HTTP-only', () => {
    const options = getSessionCookieOptions(parseEnv({ NODE_ENV: 'test' }));

    expect(options.httpOnly).toBe(true);
    expect(options.path).toBe('/');
    expect(options.maxAge).toBeGreaterThan(0);
  });

  it('keeps the CSRF cookie readable by the browser', () => {
    const options = getCsrfCookieOptions(parseEnv({ NODE_ENV: 'test' }));

    expect(options.httpOnly).toBe(false);
  });

  it('clears the session cookie with the same attributes', () => {
    const env = parseEnv({ NODE_ENV: 'test' });
    const options = getClearedSessionCookieOptions(env);
    const original = getSessionCookieOptions(env);

    expect(options.maxAge).toBe(0);
    expect(options.httpOnly).toBe(original.httpOnly);
    expect(options.sameSite).toBe(original.sameSite);
    expect(options.path).toBe(original.path);
  });

  it('marks the cookies Secure in production', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      SESSION_SECRET: 'a'.repeat(48),
    });

    expect(isSecureCookie(env)).toBe(true);
    expect(getSessionCookieOptions(env).secure).toBe(true);
  });

  it('keeps the cookies usable over plain HTTP in development', () => {
    expect(isSecureCookie(parseEnv({ NODE_ENV: 'development' }))).toBe(false);
  });

  it('derives the cookie lifetime from the configured session duration', () => {
    const env = parseEnv({ NODE_ENV: 'test', SESSION_TTL_HOURS: '2' });

    expect(getSessionTtlMs(env)).toBe(2 * 60 * 60 * 1000);
    expect(getSessionCookieOptions(env).maxAge).toBe(2 * 60 * 60 * 1000);
  });
});

describe('CSRF tokens', () => {
  it('creates a token the server recognises', () => {
    const token = createCsrfToken(parseEnv({ NODE_ENV: 'test' }));

    expect(verifyCsrfToken(token, parseEnv({ NODE_ENV: 'test' }))).toBe(true);
  });

  it('rejects a forged token', () => {
    expect(verifyCsrfToken('nonce.invalid-signature', parseEnv({ NODE_ENV: 'test' }))).toBe(false);
    expect(verifyCsrfToken('no-separator', parseEnv({ NODE_ENV: 'test' }))).toBe(false);
    expect(verifyCsrfToken('', parseEnv({ NODE_ENV: 'test' }))).toBe(false);
  });

  it('rejects a token that was signed with another secret', () => {
    const token = createCsrfToken(
      parseEnv({ NODE_ENV: 'test', SESSION_SECRET: 'a'.repeat(48) }),
    );

    expect(verifyCsrfToken(token, parseEnv({ NODE_ENV: 'test', SESSION_SECRET: 'b'.repeat(48) }))).toBe(
      false,
    );
  });

  it('compares strings without throwing on a different length', () => {
    expect(safeCompare('abc', 'abc')).toBe(true);
    expect(safeCompare('abc', 'abcd')).toBe(false);
  });
});

describe('cookie parsing', () => {
  it('reads every cookie of a header', () => {
    const jar = parseCookieHeader('mc_session=abc; mc_csrf=def');

    expect(jar[SESSION_COOKIE_NAME]).toBe('abc');
    expect(jar[CSRF_COOKIE_NAME]).toBe('def');
  });

  it('ignores an empty header and malformed pairs', () => {
    expect(parseCookieHeader(undefined)).toEqual({});
    expect(parseCookieHeader('')).toEqual({});
    expect(parseCookieHeader('broken')).toEqual({});
    expect(parseCookieHeader('=value')).toEqual({});
  });

  it('decodes a percent encoded value', () => {
    expect(parseCookieHeader('mc_session=a%2Bb').mc_session).toBe('a+b');
  });
});
