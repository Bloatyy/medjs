import { ORDER_STATUSES } from './cart.js';
import { USER_ROLES } from './auth.js';

/** Order route paths (relative to the API prefix). */
export const ORDER_ROUTES = {
  customerList: '/orders',
  customerDetail: '/orders/:id',
  customerCancel: '/orders/:id/cancel',
  customerInvoice: '/orders/:id/invoice',
  staffList: '/staff/orders',
  staffDetail: '/staff/orders/:id',
  staffStatus: '/staff/orders/:id/status',
};

/** Order pagination constraints. */
export const ORDER_PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_PAGE: 1000,
  MAX_LIMIT: 50,
};

/** Allowed order cancellation statuses by a customer. */
export const CUSTOMER_CANCELLABLE_STATUSES = [
  ORDER_STATUSES.PLACED,
  ORDER_STATUSES.CONFIRMED,
];

/**
 * Valid state transitions for the order lifecycle.
 */
export const ORDER_STATUS_TRANSITIONS = {
  [ORDER_STATUSES.PLACED]: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.CONFIRMED]: [ORDER_STATUSES.PROCESSING, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PROCESSING]: [ORDER_STATUSES.READY_FOR_DISPATCH, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.READY_FOR_DISPATCH]: [ORDER_STATUSES.SHIPPED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.SHIPPED]: [ORDER_STATUSES.OUT_FOR_DELIVERY],
  [ORDER_STATUSES.OUT_FOR_DELIVERY]: [ORDER_STATUSES.DELIVERED],
  [ORDER_STATUSES.DELIVERED]: [],
  [ORDER_STATUSES.CANCELLED]: [],
};

/**
 * Checks if a status transition is permitted.
 */
export function isValidOrderStatusTransition(from, to) {
  const allowed = ORDER_STATUS_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}

/**
 * Checks if a specific role is allowed to transition an order from `from` to `to`.
 *
 * Rules:
 * - Admin can execute any valid transition (including cancellation, dispatch, etc.).
 * - Pharmacist can perform clinical / fulfilment steps:
 *     placed -> confirmed, confirmed -> processing, processing -> ready_for_dispatch,
 *     and can cancel orders prior to dispatch if dispensing issue occurs.
 * - Customer can only cancel placed or confirmed orders.
 */
export function canRoleTransitionOrderStatus(
  role,
  from,
  to,
) {
  if (!isValidOrderStatusTransition(from, to)) {
    return false;
  }

  if (role === USER_ROLES.ADMIN) {
    return true;
  }

  if (role === USER_ROLES.PHARMACIST) {
    if (to === ORDER_STATUSES.CANCELLED) {
      return (
        from === ORDER_STATUSES.PLACED ||
        from === ORDER_STATUSES.CONFIRMED ||
        from === ORDER_STATUSES.PROCESSING ||
        from === ORDER_STATUSES.READY_FOR_DISPATCH
      );
    }
    return (
      (from === ORDER_STATUSES.PLACED && to === ORDER_STATUSES.CONFIRMED) ||
      (from === ORDER_STATUSES.CONFIRMED && to === ORDER_STATUSES.PROCESSING) ||
      (from === ORDER_STATUSES.PROCESSING && to === ORDER_STATUSES.READY_FOR_DISPATCH)
    );
  }

  if (role === USER_ROLES.CUSTOMER) {
    return to === ORDER_STATUSES.CANCELLED && CUSTOMER_CANCELLABLE_STATUSES.includes(from);
  }

  return false;
}
