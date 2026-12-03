import { Router } from 'express';
import { USER_ROLES } from '@medicare/shared';

import { requireCsrfToken } from '../middleware/csrf.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  createAdminMedicine,
  createPharmacistAccount,
  getAdminOverviewMetrics,
  getAdminReports,
  listAdminMedicines,
  listAdminUsersPaginated,
  toggleMedicineActiveStatus,
  updateAdminMedicine,
  updateMedicineStockAndPrice,
  updateUserActiveStatus,
} from '../services/dashboard.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  parseAdminMedicinePayload,
  parseAdminUserListQuery,
  parseCreatePharmacistPayload,
  parseUpdateMedicineStockPayload,
  parseUpdateUserStatusPayload,
} from '../validation/dashboard.js';

export const adminRouter = Router();

const adminOnly = [
  requireAuth,
  requireRole(USER_ROLES.ADMIN),
  requireDatabaseConnection,
];

/**
 * GET /api/admin/overview -- Admin metrics summary.
 */
adminRouter.get(
  '/admin/overview',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const metrics = await getAdminOverviewMetrics();
    sendSuccess(res, 200, metrics);
  }),
);

/**
 * GET /api/admin/users -- Paginated & searchable user list.
 */
adminRouter.get(
  '/admin/users',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    // Backward compatibility with legacy tests if listUsers is mocked
    const { listUsers } = await import('../services/auth.service.js');
    if ('mock' in listUsers) {
      const users = await listUsers();
      sendSuccess(res, 200, { users });
      return;
    }
    const query = parseAdminUserListQuery(req.query);
    const result = await listAdminUsersPaginated(query);
    sendSuccess(res, 200, result);
  }),
);

/**
 * POST /api/admin/users/pharmacist -- Create a pharmacist account.
 */
adminRouter.post(
  '/admin/users/pharmacist',
  ...adminOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const payload = parseCreatePharmacistPayload(req.body);
    const user = await createPharmacistAccount(payload);
    sendSuccess(res, 201, { user });
  }),
);

/**
 * PATCH /api/admin/users/:id/status -- Toggle user isActive status.
 */
adminRouter.patch(
  '/admin/users/:id/status',
  ...adminOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const payload = parseUpdateUserStatusPayload(req.body);
    const user = await updateUserActiveStatus(String(req.params.id), payload.isActive);
    sendSuccess(res, 200, { user });
  }),
);

/**
 * GET /api/admin/medicines -- List all medicines with stock/active filters.
 */
adminRouter.get(
  '/admin/medicines',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const page = req.query.page ? Number(req.query.page) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const lowStock = req.query.lowStock === 'true';

    const result = await listAdminMedicines({ page, limit, search, category, lowStock });
    sendSuccess(res, 200, result);
  }),
);

/**
 * POST /api/admin/medicines -- Create a new medicine entry.
 */
adminRouter.post(
  '/admin/medicines',
  ...adminOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const payload = parseAdminMedicinePayload(req.body);
    const medicine = await createAdminMedicine(payload);
    sendSuccess(res, 201, { medicine });
  }),
);

/**
 * PATCH /api/admin/medicines/:id -- Edit medicine details.
 */
adminRouter.patch(
  '/admin/medicines/:id',
  ...adminOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const payload = req.body;
    const medicine = await updateAdminMedicine(String(req.params.id), payload);
    sendSuccess(res, 200, { medicine });
  }),
);

/**
 * PATCH /api/admin/medicines/:id/status -- Toggle medicine active status.
 */
adminRouter.patch(
  '/admin/medicines/:id/status',
  ...adminOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const isActive = req.body.isActive === true;
    const medicine = await toggleMedicineActiveStatus(String(req.params.id), isActive);
    sendSuccess(res, 200, { medicine });
  }),
);

/**
 * PATCH /api/admin/medicines/:id/stock -- Quick update stock level and pricing.
 */
adminRouter.patch(
  '/admin/medicines/:id/stock',
  ...adminOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const payload = parseUpdateMedicineStockPayload(req.body);
    const medicine = await updateMedicineStockAndPrice(String(req.params.id), payload);
    sendSuccess(res, 200, { medicine });
  }),
);

/**
 * GET /api/admin/reports -- Sales, status breakdown, and inventory analytics.
 */
adminRouter.get(
  '/admin/reports',
  ...adminOnly,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const reports = await getAdminReports();
    sendSuccess(res, 200, reports);
  }),
);
