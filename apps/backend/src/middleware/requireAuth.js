

import { SESSION_COOKIE_NAME } from '@medicare/shared';

import { getClearedSessionCookieOptions } from '../config/session.js';
import { findUserById, toPublicUser } from '../services/auth.service.js';
import { deleteSessionByToken, findSessionByToken } from '../services/session.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { readCookie } from '../utils/cookies.js';

/**
 * Rejects a request that does not carry a valid session.
 *
 * The session cookie is the only source of identity: a user id or a role
 * supplied by the browser is never trusted.
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = readCookie(req, SESSION_COOKIE_NAME);

  if (!token) {
    throw new ApiError(401, 'AUTH_REQUIRED', 'You must be signed in to continue.');
  }

  const session = await findSessionByToken(token);

  if (!session) {
    res.clearCookie(SESSION_COOKIE_NAME, getClearedSessionCookieOptions());

    throw new ApiError(401, 'SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
  }

  const document = await findUserById(session.userId);

  if (!document) {
    await deleteSessionByToken(token);
    res.clearCookie(SESSION_COOKIE_NAME, getClearedSessionCookieOptions());

    throw new ApiError(401, 'SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
  }

  if (!document.isActive) {
    await deleteSessionByToken(token);
    res.clearCookie(SESSION_COOKIE_NAME, getClearedSessionCookieOptions());

    throw new ApiError(
      401,
      'ACCOUNT_INACTIVE',
      'This account is not active. Please contact MediCare+ support.',
    );
  }

  req.auth = {
    user: toPublicUser(document),
    sessionId: session._id.toString(),
  };

  next();
});

/**
 * Returns the authenticated context of a protected request.
 *
 * The guard is a safety net for the type checker: the middleware always
 * sets the context before a protected handler runs.
 */
export function requireAuthContext(req) {
  if (!req.auth) {
    throw new ApiError(401, 'AUTH_REQUIRED', 'You must be signed in to continue.');
  }

  return req.auth;
}
