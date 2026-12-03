import { Router } from 'express';

import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from '@medicare/shared';

import {
  createCsrfToken,
  getClearedSessionCookieOptions,
  getCsrfCookieOptions,
  getSessionCookieOptions,
} from '../config/session.js';
import { getEnv } from '../config/env.js';
import { requireCsrfToken } from '../middleware/csrf.js';
import { attemptedEmail, clientIp, rateLimit } from '../middleware/rateLimit.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import { authenticateUser, registerUser } from '../services/auth.service.js';
import { createSession, deleteSessionByToken } from '../services/session.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { readCookie } from '../utils/cookies.js';
import { sendSuccess } from '../utils/response.js';
import { parseLoginPayload, parseRegisterPayload } from '../validation/auth.js';

export const authRouter = Router();

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

/** The integration suite signs in many times from one address. */
const isTestRun = () => getEnv().NODE_ENV === 'test';

/**
 * Sign-in limits: one account can be tried 10 times per 15 minutes from an
 * address (password guessing), and one address 50 times overall (trying many
 * accounts). Sign-up: 10 new accounts per hour from one address.
 */
const loginPerAccount = rateLimit({
  name: 'login-account',
  windowMs: FIFTEEN_MINUTES,
  max: 10,
  key: (req) => clientIp(req) + '|' + attemptedEmail(req),
  disabled: isTestRun,
});

const loginPerAddress = rateLimit({
  name: 'login-address',
  windowMs: FIFTEEN_MINUTES,
  max: 50,
  key: clientIp,
  disabled: isTestRun,
});

const registerPerAddress = rateLimit({
  name: 'register-address',
  windowMs: ONE_HOUR,
  max: 10,
  key: clientIp,
  disabled: isTestRun,
});

/** Collects the optional session metadata of the client. */
function sessionContext(req) {
  const userAgent = req.get('user-agent');

  return {
    ...(userAgent ? { userAgent } : {}),
    ...(req.ip ? { ip: req.ip } : {}),
  };
}

/**
 * POST /api/auth/register — creates a customer account and signs it in.
 *
 * The account always gets the public customer role and a freshly hashed
 * password.
 */
authRouter.post(
  '/auth/register',
  registerPerAddress,
  requireDatabaseConnection,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const input = parseRegisterPayload(req.body);
    const user = await registerUser(input);
    const session = await createSession(user.id, sessionContext(req));

    res.cookie(SESSION_COOKIE_NAME, session.token, getSessionCookieOptions());

    sendSuccess(res, 201, { user });
  }),
);

/**
 * POST /api/auth/login — verifies the credentials and starts a session.
 */
authRouter.post(
  '/auth/login',
  loginPerAddress,
  loginPerAccount,
  requireDatabaseConnection,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const input = parseLoginPayload(req.body);
    const user = await authenticateUser(input.email, input.password);
    const session = await createSession(user.id, sessionContext(req));

    res.cookie(SESSION_COOKIE_NAME, session.token, getSessionCookieOptions());

    sendSuccess(res, 200, { user });
  }),
);

/**
 * POST /api/auth/logout — invalidates the session on the server.
 *
 * The cookie is always cleared, even when no session existed, so the
 * response is the same for every caller.
 */
authRouter.post(
  '/auth/logout',
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const token = readCookie(req, SESSION_COOKIE_NAME);

    if (token) {
      await deleteSessionByToken(token);
    }

    res.clearCookie(SESSION_COOKIE_NAME, getClearedSessionCookieOptions());

    sendSuccess(res, 200, { loggedOut: true });
  }),
);

/**
 * GET /api/auth/me — returns the account of the current session.
 */
authRouter.get(
  '/auth/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);

    sendSuccess(res, 200, { user: auth.user });
  }),
);

/**
 * GET /api/auth/csrf — issues a CSRF token.
 *
 * The front ends call this before their first state-changing request and
 * send the token back in the X-CSRF-Token header.
 */
authRouter.get('/auth/csrf', (_req, res) => {
  const csrfToken = createCsrfToken();

  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  sendSuccess(res, 200, { csrfToken });
});
