import { Router } from 'express';
import { Types } from 'mongoose';

import { USER_ROLES } from '@medicare/shared';

import { requireCsrfToken } from '../middleware/csrf.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  findPrescriptionById,
  listPrescriptionQueue,
  reviewPrescription,
  toPrescription,
} from '../services/prescription.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  parsePrescriptionListQuery,
  prescriptionReviewSchema,
} from '../validation/prescriptions.js';

export const pharmacistRouter = Router();

/**
 * GET /api/pharmacist/prescriptions -- the review queue.
 *
 * The queue can be filtered by status and is paginated. The response never
 * contains the private storage identifier of a document.
 *
 * The queue belongs to the pharmacist: an administrator manages the
 * accounts and the platform and never reviews a prescription.
 */
pharmacistRouter.get(
  '/pharmacist/prescriptions',
  requireAuth,
  requireRole(USER_ROLES.PHARMACIST),
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    const query = parsePrescriptionListQuery(req.query);
    const result = await listPrescriptionQueue(query.status, query.page, query.limit);

    const payload = {
      prescriptions: result.prescriptions,
      pagination: result.pagination,
      filters: { status: query.status },
      pendingCount: result.pendingCount,
    };

    sendSuccess(res, 200, payload);
  }),
);

/**
 * GET /api/pharmacist/prescriptions/:id -- one prescription for review.
 */
pharmacistRouter.get(
  '/pharmacist/prescriptions/:id',
  requireAuth,
  requireRole(USER_ROLES.PHARMACIST),
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);

    if (!Types.ObjectId.isValid(id)) {
      throw new ApiError(
        400,
        'INVALID_PRESCRIPTION_ID',
        'The prescription id must be a valid MongoDB ObjectId.',
      );
    }

    const document = await findPrescriptionById(id);

    if (!document) {
      throw new ApiError(404, 'PRESCRIPTION_NOT_FOUND', 'The prescription could not be found.');
    }

    const payload = {
      prescription: toPrescription(document),
      customer: null,
    };

    sendSuccess(res, 200, payload);
  }),
);

/**
 * PATCH /api/pharmacist/prescriptions/:id/review -- approves or rejects.
 *
 * The decision is always persisted by the API: the role of the caller comes
 * from the server side session and never from the request body. Only a
 * pharmacist may decide; the reviewer is stored with the id of that
 * pharmacist, never with an id that the browser supplied.
 */
pharmacistRouter.patch(
  '/pharmacist/prescriptions/:id/review',
  requireAuth,
  requireRole(USER_ROLES.PHARMACIST),
  requireCsrfToken,
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const id = String(req.params.id);

    if (!Types.ObjectId.isValid(id)) {
      throw new ApiError(
        400,
        'INVALID_PRESCRIPTION_ID',
        'The prescription id must be a valid MongoDB ObjectId.',
      );
    }

    const parsed = prescriptionReviewSchema.safeParse(req.body);

    if (!parsed.success) {
      throw parsed.error;
    }

    const prescription = await reviewPrescription({
      id,
      reviewerId: auth.user.id,
      reviewerName: auth.user.name,
      decision: parsed.data.decision,
      ...(parsed.data.rejectionReason ? { rejectionReason: parsed.data.rejectionReason } : {}),
    });

    sendSuccess(res, 200, { prescription });
  }),
);

/**
 * GET /api/pharmacist/overview -- Pharmacist dashboard operational metrics.
 */
pharmacistRouter.get(
  '/pharmacist/overview',
  requireAuth,
  requireRole(USER_ROLES.PHARMACIST),
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const { getPharmacistDashboardOverview } = await import('../services/dashboard.service.js');
    const overview = await getPharmacistDashboardOverview();
    sendSuccess(res, 200, overview);
  }),
);
