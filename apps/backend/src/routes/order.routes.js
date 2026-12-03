import { Router } from 'express';

import { USER_ROLES } from '@medicare/shared';

import { requireCsrfToken } from '../middleware/csrf.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  assertOrderFound,
  cancelCustomerOrder,
  findCustomerOrderById,
  findOrderByIdOrNumber,
  listCustomerOrders,
  listStaffOrders,
  toPublicOrder,
  transitionOrderStatus,
} from '../services/order.service.js';
import { generateInvoiceHtml } from '../services/invoice.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  parseCancelOrderPayload,
  parseCustomerOrderListQuery,
  parseStaffOrderListQuery,
  parseUpdateOrderStatusPayload,
} from '../validation/orders.js';

export const ordersRouter = Router();

const customerOnly = [
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  requireDatabaseConnection,
];

const staffOnly = [
  requireAuth,
  requireRole(USER_ROLES.ADMIN, USER_ROLES.PHARMACIST),
  requireDatabaseConnection,
];

/**
 * GET /api/orders -- List customer orders.
 */
ordersRouter.get(
  '/orders',
  ...customerOnly,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const query = parseCustomerOrderListQuery(req.query);
    const result = await listCustomerOrders(auth.user.id, query.page, query.limit, query.sort);

    sendSuccess(res, 200, result);
  }),
);

/**
 * GET /api/orders/:id -- Get a single customer order by ID or orderNumber.
 */
ordersRouter.get(
  '/orders/:id',
  ...customerOnly,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const order = assertOrderFound(
      await findCustomerOrderById(auth.user.id, String(req.params.id)),
    );

    sendSuccess(res, 200, { order });
  }),
);

/**
 * POST /api/orders/:id/cancel -- Cancel a customer order if status permits.
 */
ordersRouter.post(
  '/orders/:id/cancel',
  ...customerOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const payload = parseCancelOrderPayload(req.body);
    const order = await cancelCustomerOrder(auth.user.id, String(req.params.id), payload.reason);

    sendSuccess(res, 200, { order });
  }),
);

/**
 * GET /api/orders/:id/invoice -- View customer invoice (HTML format).
 */
ordersRouter.get(
  '/orders/:id/invoice',
  requireAuth,
  requireDatabaseConnection,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const idOrNum = String(req.params.id);

    const orderDoc = await findOrderByIdOrNumber(idOrNum);
    if (!orderDoc) {
      res.status(404).send('Order not found');
      return;
    }

    // Role check: customer must own the order; staff (admin/pharmacist) can view
    const isOwner = orderDoc.userId.toString() === auth.user.id;
    const isStaff = auth.user.role === USER_ROLES.ADMIN || auth.user.role === USER_ROLES.PHARMACIST;

    if (!isOwner && !isStaff) {
      res.status(403).send('Forbidden: Access to this invoice is denied');
      return;
    }

    const publicOrder = toPublicOrder(orderDoc);
    const html = generateInvoiceHtml(publicOrder, orderDoc.deliveryAddress.fullName, isOwner ? auth.user.email : undefined);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(html);
  }),
);

/**
 * GET /api/staff/orders -- Staff list all orders with filters.
 */
ordersRouter.get(
  '/staff/orders',
  ...staffOnly,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const query = parseStaffOrderListQuery(req.query);
    const result = await listStaffOrders({
      page: query.page,
      limit: query.limit,
      status: query.status,
      search: query.search,
    });

    sendSuccess(res, 200, result);
  }),
);

/**
 * GET /api/staff/orders/:id -- Staff view order detail.
 */
ordersRouter.get(
  '/staff/orders/:id',
  ...staffOnly,
  asyncHandler(async (req, res) => {
    requireAuthContext(req);
    const orderDoc = await findOrderByIdOrNumber(String(req.params.id));
    if (!orderDoc) {
      res.status(404).json({ success: false, error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } });
      return;
    }

    sendSuccess(res, 200, { order: toPublicOrder(orderDoc) });
  }),
);

/**
 * PATCH /api/staff/orders/:id/status -- Staff update order status according to lifecycle rules.
 */
ordersRouter.patch(
  '/staff/orders/:id/status',
  ...staffOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const payload = parseUpdateOrderStatusPayload(req.body);

    const updated = await transitionOrderStatus({
      idOrOrderNumber: String(req.params.id),
      targetStatus: payload.status,
      staffUser: {
        id: auth.user.id,
        name: auth.user.name,
        role: auth.user.role,
      },
      note: payload.note,
    });

    sendSuccess(res, 200, { order: updated });
  }),
);
