import { Router } from 'express';

import { REVIEW_ROUTES, USER_ROLES } from '@medicare/shared';

import { requireCsrfToken } from '../middleware/csrf.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { listReviews, saveReview } from '../services/review.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { parseCreateReviewPayload } from '../validation/reviews.js';

export const reviewRouter = Router();

/** GET /api/reviews -- the newest customer reviews, readable by everyone. */
reviewRouter.get(
  REVIEW_ROUTES.collection,
  requireDatabaseConnection,
  asyncHandler(async (_req, res) => {
    const reviews = await listReviews();

    sendSuccess(res, 200, { reviews });
  }),
);

/**
 * POST /api/reviews -- writes or replaces the review of the signed-in
 * customer. Only customers review the pharmacy: staff accounts get 403.
 */
reviewRouter.post(
  REVIEW_ROUTES.collection,
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  requireDatabaseConnection,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const input = parseCreateReviewPayload(req.body);
    const review = await saveReview(auth.user, input);

    sendSuccess(res, 200, { review });
  }),
);
