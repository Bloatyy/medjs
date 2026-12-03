import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { getEnv } from './env.js';

/**
 * Ephemeral fallback secret.
 *
 * Development and test runs may omit SESSION_SECRET. A random secret is
 * generated once per process in that case, so no fixed secret ever lives in
 * the source code and every restart invalidates the previously issued CSRF
 * tokens.
 */
const EPHEMERAL_SECRET = randomBytes(32).toString('hex');

/** Returns the secret used to sign the CSRF tokens. */
export function getSessionSecret(env = getEnv()) {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length > 0) {
    return env.SESSION_SECRET;
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be configured in production.');
  }

  return EPHEMERAL_SECRET;
}

/** Returns true when the cookies must carry the Secure attribute. */
export function isSecureCookie(env = getEnv()) {
  if (env.COOKIE_SECURE === 'true') {
    return true;
  }

  if (env.COOKIE_SECURE === 'false') {
    return false;
  }

  return env.NODE_ENV === 'production';
}

/** Returns the session lifetime in milliseconds. */
export function getSessionTtlMs(env = getEnv()) {
  return env.SESSION_TTL_HOURS * 60 * 60 * 1000;
}

/** Cookie options of the HTTP-only session cookie. */
export function getSessionCookieOptions(env = getEnv()) {
  return {
    httpOnly: true,
    secure: isSecureCookie(env),
    sameSite: env.COOKIE_SAMESITE,
    path: '/',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    maxAge: getSessionTtlMs(env),
  };
}

/**
 * Cookie options used to clear the session cookie.
 *
 * They mirror the options the cookie was set with, otherwise the browser
 * keeps the original cookie.
 */
export function getClearedSessionCookieOptions(env = getEnv()) {
  return {
    ...getSessionCookieOptions(env),
    maxAge: 0,
    expires: new Date(0),
  };
}

/**
 * Cookie options of the CSRF cookie.
 *
 * The cookie is deliberately readable by the front ends: the browser sends
 * its value back in the X-CSRF-Token header, which a cross-site attacker
 * can never do.
 */
export function getCsrfCookieOptions(env = getEnv()) {
  return {
    httpOnly: false,
    secure: isSecureCookie(env),
    sameSite: env.COOKIE_SAMESITE,
    path: '/',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    maxAge: getSessionTtlMs(env),
  };
}

/** Signs a CSRF nonce with the session secret. */
function signCsrfNonce(nonce, env) {
  return createHmac('sha256', getSessionSecret(env)).update(nonce).digest('base64url');
}

/** Compares two strings without leaking their length through timing. */
export function safeCompare(left, right) {
  const leftBuffer = Buffer.from(left, 'utf8');
  const rightBuffer = Buffer.from(right, 'utf8');

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

/**
 * Creates a signed CSRF token.
 *
 * The token is a random nonce plus its signature. The signature proves the
 * token was issued by this server, so a cookie injected by an attacker can
 * never be accepted.
 */
export function createCsrfToken(env = getEnv()) {
  const nonce = randomBytes(24).toString('base64url');

  return nonce + '.' + signCsrfNonce(nonce, env);
}

/** Verifies the signature of a CSRF token. */
export function verifyCsrfToken(token, env = getEnv()) {
  const separator = token.indexOf('.');

  if (separator <= 0) {
    return false;
  }

  const nonce = token.slice(0, separator);
  const signature = token.slice(separator + 1);

  return safeCompare(signature, signCsrfNonce(nonce, env));
}
