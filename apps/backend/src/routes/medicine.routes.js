import { Router } from 'express';
import { isValidObjectId } from 'mongoose';

import { isDatabaseConnected } from '../config/database.js';
import {
  findMedicineById,
  findMedicineBySlug,
  listMedicineCategories,
  listMedicines,
} from '../services/medicine.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { parseCatalogQueryParams } from '../validation/catalog.js';

export const medicineRouter = Router();

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Copies the known query parameters out of the request.
 *
 * Unknown parameters are ignored and empty values are treated as absent, so
 * only validated data ever reaches the query schema.
 */
function collectQueryParams(query) {
  const pick = (key) => {
    const value = query[key];

    if (typeof value === 'string') {
      return value.trim() === '' ? undefined : value;
    }

    if (Array.isArray(value)) {
      return value.map((entry) => String(entry));
    }

    return undefined;
  };

  return {
    search: pick('search'),
    category: pick('category'),
    availability: pick('availability'),
    sort: pick('sort'),
    page: pick('page'),
    limit: pick('limit'),
  };
}

/** Fails fast with a clear error when MongoDB is not connected. */
function requireDatabase() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      'DATABASE_UNAVAILABLE',
      'The medicine catalogue is unavailable because MongoDB is not connected.',
    );
  }
}

/** GET /api/medicines — browse, search, filter, sort and paginate. */
medicineRouter.get(
  '/medicines',
  asyncHandler(async (req, res) => {
    requireDatabase();

    const query = parseCatalogQueryParams(collectQueryParams(req.query));
    const result = await listMedicines(query);

    const payload = {
      medicines: result.medicines,
      pagination: result.pagination,
      filters: {
        search: query.search ? query.search : null,
        category: query.category,
        availability: query.availability,
        sort: query.sort,
      },
    };

    sendSuccess(res, 200, payload);
  }),
);

/** GET /api/medicines/categories — category list with live counts. */
medicineRouter.get(
  '/medicines/categories',
  asyncHandler(async (_req, res) => {
    requireDatabase();

    const payload = await listMedicineCategories();

    sendSuccess(res, 200, payload);
  }),
);

/** GET /api/medicines/slug/:slug — a single medicine addressed by slug. */
medicineRouter.get(
  '/medicines/slug/:slug',
  asyncHandler(async (req, res) => {
    requireDatabase();

    const rawSlug = req.params.slug;
    const slug = typeof rawSlug === 'string' ? rawSlug : '';

    if (!SLUG_PATTERN.test(slug)) {
      throw new ApiError(400, 'INVALID_MEDICINE_SLUG', 'The medicine slug is not valid.');
    }

    const medicine = await findMedicineBySlug(slug);

    if (!medicine) {
      throw new ApiError(404, 'MEDICINE_NOT_FOUND', 'No medicine was found for that slug.');
    }

    sendSuccess(res, 200, medicine);
  }),
);

/** GET /api/medicines/:id — a single medicine addressed by MongoDB id. */
medicineRouter.get(
  '/medicines/:id',
  asyncHandler(async (req, res) => {
    requireDatabase();

    const rawId = req.params.id;
    const id = typeof rawId === 'string' ? rawId : '';

    if (!isValidObjectId(id)) {
      throw new ApiError(
        400,
        'INVALID_MEDICINE_ID',
        'The medicine id must be a valid MongoDB ObjectId.',
      );
    }

    const medicine = await findMedicineById(id);

    if (!medicine) {
      throw new ApiError(404, 'MEDICINE_NOT_FOUND', 'No medicine was found for that id.');
    }

    sendSuccess(res, 200, medicine);
  }),
);

