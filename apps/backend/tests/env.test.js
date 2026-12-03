import { describe, expect, it } from 'vitest';

import { LOCAL_FRONTEND_ORIGINS } from '@medicare/shared';

import { parseCorsOrigins, parseEnv } from '../src/config/env.js';

describe('parseEnv', () => {
  it('applies sensible defaults', () => {
    const env = parseEnv({});

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
    expect(env.DATABASE_URL).toBeUndefined();
  });

  it('coerces the port to a number', () => {
    expect(parseEnv({ PORT: '5123' }).PORT).toBe(5123);
  });

  it('rejects an invalid port', () => {
    expect(() => parseEnv({ PORT: 'not-a-port' })).toThrow(/Invalid environment configuration/);
  });

  it('rejects a database url that is not a mongodb connection string', () => {
    expect(() => parseEnv({ DATABASE_URL: 'postgres://localhost/medicare' })).toThrow(
      /Invalid environment configuration/,
    );
  });

  it('accepts a valid mongodb connection string', () => {
    const env = parseEnv({ DATABASE_URL: 'mongodb://127.0.0.1:27017/medicare-plus' });

    expect(env.DATABASE_URL).toBe('mongodb://127.0.0.1:27017/medicare-plus');
  });

  it('applies the session defaults', () => {
    const env = parseEnv({});

    expect(env.SESSION_TTL_HOURS).toBe(24);
    expect(env.COOKIE_SECURE).toBe('auto');
    expect(env.COOKIE_SAMESITE).toBe('lax');
    expect(env.SESSION_SECRET).toBeUndefined();
  });

  it('coerces the session duration to a number of hours', () => {
    expect(parseEnv({ SESSION_TTL_HOURS: '8' }).SESSION_TTL_HOURS).toBe(8);
  });

  it('rejects a session duration that is not a whole number of hours', () => {
    expect(() => parseEnv({ SESSION_TTL_HOURS: '1.5' })).toThrow(
      /Invalid environment configuration/,
    );
  });

  it('rejects a session secret that is too short', () => {
    expect(() => parseEnv({ SESSION_SECRET: 'too-short' })).toThrow(
      /Invalid environment configuration/,
    );
  });

  it('treats an empty session secret as not configured', () => {
    expect(parseEnv({ SESSION_SECRET: '' }).SESSION_SECRET).toBeUndefined();
    expect(parseEnv({ SESSION_SECRET: '   ' }).SESSION_SECRET).toBeUndefined();
  });

  it('still rejects a session secret that is one character too short', () => {
    expect(() => parseEnv({ SESSION_SECRET: 'a'.repeat(31) })).toThrow(
      /Invalid environment configuration/,
    );
  });

  it('requires a session secret in production', () => {
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(
      /SESSION_SECRET is required in production/,
    );
  });

  it('accepts a strong session secret in production', () => {
    const env = parseEnv({ NODE_ENV: 'production', SESSION_SECRET: 'a'.repeat(48) });

    expect(env.SESSION_SECRET).toHaveLength(48);
  });

  it('requires a secure cookie when the SameSite policy is none', () => {
    expect(() =>
      parseEnv({ COOKIE_SAMESITE: 'none', COOKIE_SECURE: 'auto' }),
    ).toThrow(/COOKIE_SECURE must be true/);
  });

  it('requires Razorpay key id and secret to be configured together', () => {
    expect(() => parseEnv({ RAZORPAY_KEY_ID: 'rzp_test_12345' })).toThrow(
      /RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET have to be configured together/,
    );
    expect(() => parseEnv({ RAZORPAY_KEY_SECRET: 'secret_12345' })).toThrow(
      /RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET have to be configured together/,
    );
  });

  it('requires test keys outside production and accepts valid test credentials', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'development',
        RAZORPAY_KEY_ID: 'rzp_live_12345',
        RAZORPAY_KEY_SECRET: 'secret_12345',
      }),
    ).toThrow(/must be a test key/);

    const env = parseEnv({
      NODE_ENV: 'development',
      RAZORPAY_KEY_ID: 'rzp_test_12345',
      RAZORPAY_KEY_SECRET: 'secret_12345',
    });
    expect(env.RAZORPAY_KEY_ID).toBe('rzp_test_12345');
  });
});

describe('parseCorsOrigins', () => {
  it('splits and trims the configured origins', () => {
    expect(parseCorsOrigins('http://localhost:5173, http://localhost:3000')).toEqual([
      'http://localhost:5173',
      'http://localhost:3000',
    ]);
  });

  it('drops empty entries', () => {
    expect(parseCorsOrigins('http://localhost:5173,,')).toEqual(['http://localhost:5173']);
  });

  it('strips trailing slashes so origins match the browser Origin header', () => {
    expect(parseCorsOrigins('https://example.vercel.app/, http://localhost:5173//')).toEqual([
      'https://example.vercel.app',
      'http://localhost:5173',
    ]);
  });

  it('allows every local front end by default', () => {
    const origins = parseCorsOrigins(parseEnv({}).CORS_ORIGINS);

    expect(origins).toContain(LOCAL_FRONTEND_ORIGINS.reactDev);
    expect(origins).toContain(LOCAL_FRONTEND_ORIGINS.nextDev);
    expect(origins).toContain(LOCAL_FRONTEND_ORIGINS.reactPreview);
  });
});
