import { Router } from 'express';
import { Types } from 'mongoose';

import { canReviewPrescriptions } from '@medicare/shared';

import { requireCsrfToken } from '../middleware/csrf.js';
import { parsePrescriptionUpload } from '../middleware/prescriptionUpload.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import {
  createPrescription,
  findPrescriptionById,
  findPrescriptionOfUser,
  listMyPrescriptions,
  toPrescription,
} from '../services/prescription.service.js';
import { getPrescriptionStorage } from '../services/storage/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { parsePrescriptionListQuery } from '../validation/prescriptions.js';

export const prescriptionRouter = Router();

/**
 * Rejects an id that is not a MongoDB ObjectId.
 *
 * The check happens before the database is touched, so a malformed id can
 * never be turned into a query.
 */
function assertValidId(id) {
  if (!Types.ObjectId.isValid(id)) {
    throw new ApiError(
      400,
      'INVALID_PRESCRIPTION_ID',
      'The prescription id must be a valid MongoDB ObjectId.',
    );
  }
}

/**
 * True when the caller may read the documents of a prescription.
 *
 * Only a pharmacist reads the prescription of another customer; an
 * administrator is never treated as a pharmacist.
 */
function isReviewer(req) {
  const auth = req.auth;

  return auth ? canReviewPrescriptions(auth.user.role) : false;
}

/**
 * POST /api/prescriptions -- uploads a prescription document.
 *
 * The owner is always the authenticated customer: the request body can
 * never name another user, because the only accepted form field is the
 * optional reference to the prescription that is being replaced.
 */
prescriptionRouter.post(
  '/prescriptions',
  requireAuth,
  requireCsrfToken,
  requireDatabaseConnection,
  parsePrescriptionUpload,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const upload = req.prescriptionUpload;

    if (!upload) {
      throw new ApiError(
        400,
        'PRESCRIPTION_FILE_MISSING',
        'Choose a prescription document to upload.',
      );
    }

    const fields = req.prescriptionUploadFields ?? {};
    const prescription = await createPrescription({
      userId: auth.user.id,
      upload,
      replacesPrescriptionId: fields.replacesPrescriptionId ? fields.replacesPrescriptionId : null,
    });

    sendSuccess(res, 201, { prescription });
  }),
);

/**
 * GET /api/prescriptions/me -- the prescription history of the customer.
 */
prescriptionRouter.get(
  '/prescriptions/me',
  requireAuth,
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const query = parsePrescriptionListQuery(req.query);
    const result = await listMyPrescriptions(auth.user.id, query.page, query.limit);

    const payload = {
      prescriptions: result.prescriptions,
      pagination: result.pagination,
      filters: { status: null },
    };

    sendSuccess(res, 200, payload);
  }),
);

/**
 * GET /api/prescriptions/:id -- a single prescription.
 *
 * A customer only ever sees their own prescriptions. A prescription of
 * another customer is reported as missing, so the API never confirms that
 * somebody else's document exists.
 */
prescriptionRouter.get(
  '/prescriptions/:id',
  requireAuth,
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const id = String(req.params.id);

    assertValidId(id);

    const document = isReviewer(req)
      ? await findPrescriptionById(id)
      : await findPrescriptionOfUser(id, auth.user.id);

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
 * GET /api/prescriptions/:id/file -- streams the private document.
 *
 * The file is never exposed as a public URL: it is streamed through this
 * authenticated route, with response headers that forbid the browser from
 * caching or from interpreting the content as anything but a document.
 */
prescriptionRouter.get(
  '/prescriptions/:id/file',
  requireAuth,
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const id = String(req.params.id);

    assertValidId(id);

    const document = isReviewer(req)
      ? await findPrescriptionById(id)
      : await findPrescriptionOfUser(id, auth.user.id);

    if (!document) {
      throw new ApiError(404, 'PRESCRIPTION_NOT_FOUND', 'The prescription could not be found.');
    }

    const storage = getPrescriptionStorage();
    const opened = await storage.open(document.fileKey);

    const safeName = document.originalFileName.replace(/[^A-Za-z0-9._\- ]/g, '_');

    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Length', String(document.fileSize));
    res.setHeader(
      'Content-Disposition',
      'inline; filename="' + (safeName.length > 0 ? safeName : 'prescription') + '"',
    );
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
    );

    opened.stream.on('error', () => {
      res.destroy();
    });

    opened.stream.pipe(res);
  }),
);
