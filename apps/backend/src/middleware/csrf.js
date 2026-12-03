

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from '@medicare/shared';

import { safeCompare, verifyCsrfToken } from '../config/session.js';
import { ApiError } from '../utils/ApiError.js';
import { readCookie } from '../utils/cookies.js';

const CSRF_ERROR_MESSAGE =
  'The security token is missing or invalid. Please reload the page and try again.';

/**
 * Rejects state-changing requests without a valid CSRF token.
 *
 * The protection is a signed double-submit: the server issues a token in a
 * readable cookie and expects the same value back in a header. A cross-site
 * attacker can make the browser send the cookie but can never read it, so it
 * can never produce the header value. The signature proves the cookie was
 * issued by this server, so an injected cookie is rejected as well.
 */
export const requireCsrfToken = (req, _res, next) => {
  const cookieToken = readCookie(req, CSRF_COOKIE_NAME);
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (!cookieToken || !verifyCsrfToken(cookieToken)) {
    next(new ApiError(403, 'CSRF_TOKEN_INVALID', CSRF_ERROR_MESSAGE));
    return;
  }

  if (!headerToken || !safeCompare(headerToken, cookieToken)) {
    next(new ApiError(403, 'CSRF_TOKEN_INVALID', CSRF_ERROR_MESSAGE));
    return;
  }

  next();
};
