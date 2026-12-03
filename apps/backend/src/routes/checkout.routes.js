import { Router } from 'express';

import { CHECKOUT_IDEMPOTENCY_HEADER, USER_ROLES } from '@medicare/shared';

import { requireCsrfToken } from '../middleware/csrf.js';
import { requireAuth, requireAuthContext } from '../middleware/requireAuth.js';
import { requireDatabaseConnection } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  buildCheckoutSummary,
  createRazorpayOrderForCheckout,
  placeOrder,
} from '../services/checkout.service.js';
import { assertOrderFound, findOrderByNumber } from '../services/order.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  parseCheckoutPayload,
  parseCreateRazorpayOrderPayload,
  parseIdempotencyKey,
} from '../validation/cart.js';

export const checkoutRouter = Router();

/**
 * The checkout belongs to the customer.
 *
 * A pharmacist and an administrator receive 403: the checkout is the
 * purchase of a customer, and a member of staff never buys through the cart
 * of a customer.
 */
const customerOnly = [
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  requireDatabaseConnection,
];

/**
 * GET /api/checkout/summary -- the summary of the checkout.
 *
 * Every number of the summary is calculated by the API from the current
 * catalogue, so the interface never shows a total the server would refuse.
 */
checkoutRouter.get(
  '/checkout/summary',
  ...customerOnly,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const summary = await buildCheckoutSummary(auth.user.id);

    sendSuccess(res, 200, summary);
  }),
);

/**
 * POST /api/checkout/razorpay/order -- initiates a Razorpay order for the current cart.
 */
checkoutRouter.post(
  '/checkout/razorpay/order',
  ...customerOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const input = parseCreateRazorpayOrderPayload(req.body);
    const razorpayOrder = await createRazorpayOrderForCheckout(auth.user.id, {
      ...input.deliveryAddress,
      line2: input.deliveryAddress.line2 ?? null,
    });

    sendSuccess(res, 201, razorpayOrder);
  }),
);

/**
 * POST /api/checkout -- places the order.
 *
 * The order is created from the cart of the session: the prices, the totals,
 * the stock and the prescription requirements are all decided by the API.
 * The idempotency key of the header makes a repeated submission answer with
 * the order that already exists instead of creating a second one.
 */
checkoutRouter.post(
  '/checkout',
  ...customerOnly,
  requireCsrfToken,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const input = parseCheckoutPayload(req.body);
    const idempotencyKey = parseIdempotencyKey(req.get(CHECKOUT_IDEMPOTENCY_HEADER));

    const result = await placeOrder({
      userId: auth.user.id,
      deliveryAddress: {
        ...input.deliveryAddress,
        line2: input.deliveryAddress.line2 ?? null,
      },
      paymentMethod: input.paymentMethod,
      ...(input.razorpay ? { razorpay: input.razorpay } : {}),
      ...(idempotencyKey ? { idempotencyKey } : {}),
    });

    sendSuccess(res, result.duplicate ? 200 : 201, result);
  }),
);

/**
 * GET /api/orders/:orderNumber -- one order of the signed-in customer.
 *
 * The order of another customer is reported as missing, so the API never
 * confirms that somebody else's order exists.
 */
checkoutRouter.get(
  '/orders/:orderNumber',
  ...customerOnly,
  asyncHandler(async (req, res) => {
    const auth = requireAuthContext(req);
    const order = assertOrderFound(
      await findOrderByNumber(auth.user.id, String(req.params.orderNumber)),
    );

    sendSuccess(res, 200, { order });
  }),
);
