/**
 * Controlled vocabulary for the cart, the checkout and the order.
 *
 * The values live here so the API, both front ends and the tests always
 * speak about the same cart limits, the same payment methods and the same
 * order states.
 */

/** Cart route paths (relative to the API prefix). */
export const CART_ROUTES = {
  collection: '/cart',
  items: '/cart/items',
  item: '/cart/items/:medicineId',
};

/** Checkout route paths (relative to the API prefix). */
export const CHECKOUT_ROUTES = {
  create: '/checkout',
  summary: '/checkout/summary',
  razorpayOrder: '/checkout/razorpay/order',
};

/** The header that carries the idempotency key of a checkout. */
export const CHECKOUT_IDEMPOTENCY_HEADER = 'idempotency-key';

/** The limits of a cart. */
export const CART_LIMITS = {
  /** Distinct medicines a single cart may hold. */
  MAX_DISTINCT_ITEMS: 20,
  /** Units of a single medicine a cart line may hold. */
  MAX_ITEM_QUANTITY: 10,
};

/**
 * The payment methods the project supports.
 *
 * Cash on delivery creates orders with `pending` payment status. Online
 * payment uses Razorpay (test mode in development) and marks the order `paid`
 * after backend HMAC-SHA256 signature verification.
 */
export const PAYMENT_METHODS = {
  CASH_ON_DELIVERY: 'cod',
  RAZORPAY: 'razorpay',
};

/** Ordered list of every valid payment method. */
export const PAYMENT_METHOD_VALUES = [
  PAYMENT_METHODS.CASH_ON_DELIVERY,
  PAYMENT_METHODS.RAZORPAY,
];

/** Human readable label for every payment method. */
export const PAYMENT_METHOD_LABELS = {
  [PAYMENT_METHODS.CASH_ON_DELIVERY]: 'Cash on delivery',
  [PAYMENT_METHODS.RAZORPAY]: 'Online payment (Razorpay)',
};

/** The payment states of an order. */
export const PAYMENT_STATUSES = {
  /** The money has not been collected yet. */
  PENDING: 'pending',
  /** The money has been collected. */
  PAID: 'paid',
  /** The payment attempt failed. */
  FAILED: 'failed',
};

/** Ordered list of every valid payment status. */
export const PAYMENT_STATUS_VALUES = [
  PAYMENT_STATUSES.PENDING,
  PAYMENT_STATUSES.PAID,
  PAYMENT_STATUSES.FAILED,
];

/** Human readable label for every payment status. */
export const PAYMENT_STATUS_LABELS = {
  [PAYMENT_STATUSES.PENDING]: 'Payment pending',
  [PAYMENT_STATUSES.PAID]: 'Paid',
  [PAYMENT_STATUSES.FAILED]: 'Payment failed',
};

/**
 * The order states of Module 6.
 *
 * An order begins at `placed` and follows the lifecycle through confirmation,
 * dispensing/processing, dispatch, delivery or cancellation.
 */
export const ORDER_STATUSES = {
  PLACED: 'placed',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  READY_FOR_DISPATCH: 'ready_for_dispatch',
  SHIPPED: 'shipped',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

/** Ordered list of every valid order status. */
export const ORDER_STATUS_VALUES = [
  ORDER_STATUSES.PLACED,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PROCESSING,
  ORDER_STATUSES.READY_FOR_DISPATCH,
  ORDER_STATUSES.SHIPPED,
  ORDER_STATUSES.OUT_FOR_DELIVERY,
  ORDER_STATUSES.DELIVERED,
  ORDER_STATUSES.CANCELLED,
];

/** Human readable label for every order status. */
export const ORDER_STATUS_LABELS = {
  [ORDER_STATUSES.PLACED]: 'Order placed',
  [ORDER_STATUSES.CONFIRMED]: 'Order confirmed',
  [ORDER_STATUSES.PROCESSING]: 'Processing & dispensing',
  [ORDER_STATUSES.READY_FOR_DISPATCH]: 'Ready for dispatch',
  [ORDER_STATUSES.SHIPPED]: 'Dispatched',
  [ORDER_STATUSES.OUT_FOR_DELIVERY]: 'Out for delivery',
  [ORDER_STATUSES.DELIVERED]: 'Delivered',
  [ORDER_STATUSES.CANCELLED]: 'Cancelled',
};

/**
 * The shipping charge of an order.
 *
 * The project does not define a delivery tariff yet, so the charge is zero.
 * The field exists from the very first order, so a later module can add a
 * tariff without rewriting the stored orders.
 */
export const SHIPPING_CHARGE = 0;

/**
 * The prescription readiness of a cart line.
 *
 * `approved` means the customer has an approved prescription that covers the
 * line, `missing` means no approved prescription is available for it and
 * `not-required` marks a medicine that can be ordered without a prescription.
 */
export const PRESCRIPTION_READINESS = {
  APPROVED: 'approved',
  MISSING: 'missing',
  NOT_REQUIRED: 'not-required',
};

/** The reasons why a checkout can be refused. */
export const CHECKOUT_ISSUES = {
  EMPTY_CART: 'EMPTY_CART',
  MEDICINE_UNAVAILABLE: 'MEDICINE_UNAVAILABLE',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  PRESCRIPTION_REQUIRED: 'PRESCRIPTION_REQUIRED',
};
