import { Router } from 'express';

import { requireCsrfToken } from '../middleware/csrf.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { updateUserProfile } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { parseProfileUpdatePayload } from '../validation/auth.js';

export const userRouter = Router();

/** GET /api/users/me — returns the profile of the signed-in account. */
userRouter.get(
  '/users/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);

    sendSuccess(res, 200, { user: auth.user });
  }),
);

/**
 * PATCH /api/users/me — updates the permitted profile fields.
 *
 * Only the name and the phone number are writable; the schema rejects any
 * attempt to change the role, the password hash or the account status.
 */
userRouter.patch(
  '/users/me',
  requireAuth,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const input = parseProfileUpdatePayload(req.body);
    const user = await updateUserProfile(auth.user.id, input);

    sendSuccess(res, 200, { user });
  }),
);
