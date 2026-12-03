import { Router } from 'express';

import { USER_ROLES } from '@medicare/shared';

import { requireCsrfToken } from '../middleware/csrf.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../services/cart.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { parseAddCartItemPayload, parseUpdateCartItemPayload } from '../validation/cart.js';

export const cartRouter = Router();

/**
 * The cart belongs to the customer.
 *
 * The cart is addressed through the id of the session, never through a
 * parameter of the request, so a customer can never read or change the
 * cart of somebody else. A pharmacist and an administrator receive 403:
 * they manage the pharmacy, they do not order medicines.
 */
const customerOnly = [
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  requireDatabaseConnection,
];

/** GET /api/cart -- the cart of the signed-in customer. */
cartRouter.get(
  '/cart',
  ...customerOnly,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const cart = await getCart(auth.user.id);

    sendSuccess(res, 200, cart);
  }),
);

/**
 * POST /api/cart/items -- adds a medicine to the cart.
 *
 * The body carries the medicine and the quantity only. The price, the name
 * and the stock are read from the catalogue by the API.
 */
cartRouter.post(
  '/cart/items',
  ...customerOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const input = parseAddCartItemPayload(req.body);
    const cart = await addCartItem(auth.user.id, input.medicineId, input.quantity);

    sendSuccess(res, 200, cart);
  }),
);

/** PATCH /api/cart/items/:medicineId -- changes the quantity of a line. */
cartRouter.patch(
  '/cart/items/:medicineId',
  ...customerOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const input = parseUpdateCartItemPayload(req.body);
    const cart = await updateCartItem(auth.user.id, String(req.params.medicineId), input.quantity);

    sendSuccess(res, 200, cart);
  }),
);

/** DELETE /api/cart/items/:medicineId -- removes one medicine. */
cartRouter.delete(
  '/cart/items/:medicineId',
  ...customerOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const cart = await removeCartItem(auth.user.id, String(req.params.medicineId));

    sendSuccess(res, 200, cart);
  }),
);

/** DELETE /api/cart -- empties the cart. */
cartRouter.delete(
  '/cart',
  ...customerOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const cart = await clearCart(auth.user.id);

    sendSuccess(res, 200, cart);
  }),
);
