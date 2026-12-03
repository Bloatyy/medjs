import { z } from 'zod';

import { CART_LIMITS, PAYMENT_METHODS, PAYMENT_METHOD_VALUES } from '@medicare/shared';

const MEDICINE_ID_PATTERN = /^[a-f0-9]{24}$/i;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{5,18}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{2,9}$/;

/** The id of a medicine as it travels over HTTP. */
export const medicineIdSchema = z
  .string({ error: 'The medicine id is required' })
  .trim()
  .regex(MEDICINE_ID_PATTERN, 'The medicine id must be a MongoDB ObjectId');

/** The quantity of a cart line. */
export const cartQuantitySchema = z
  .number({ error: 'The quantity is required' })
  .int('The quantity must be a whole number')
  .min(1, 'The quantity must be at least 1')
  .max(
    CART_LIMITS.MAX_ITEM_QUANTITY,
    'The quantity must be ' + CART_LIMITS.MAX_ITEM_QUANTITY + ' or lower',
  );

/**
 * The body of POST /api/cart/items.
 *
 * The schema is strict: a body that carries a price, a name or a stock is
 * rejected instead of being ignored, because the cart only ever stores the
 * medicine and the quantity.
 */
export const addCartItemSchema = z
  .object({
    medicineId: medicineIdSchema,
    quantity: cartQuantitySchema,
  })
  .strict();

/** The body of PATCH /api/cart/items/:medicineId. */
export const updateCartItemSchema = z
  .object({
    quantity: cartQuantitySchema,
  })
  .strict();

/**
 * The delivery address of a checkout.
 *
 * Every field is validated here, because the address is stored on the
 * account of the customer and printed on the order.
 */
export const deliveryAddressSchema = z
  .object({
    fullName: z
      .string({ error: 'The name of the recipient is required' })
      .trim()
      .min(2, 'The name of the recipient must be at least 2 characters long')
      .max(80, 'The name of the recipient must be at most 80 characters long'),
    phone: z
      .string({ error: 'The contact number is required' })
      .trim()
      .min(6, 'The contact number must be at least 6 characters long')
      .max(20, 'The contact number must be at most 20 characters long')
      .regex(
        PHONE_PATTERN,
        'The contact number may only contain digits, spaces, dashes and a leading +',
      ),
    line1: z
      .string({ error: 'The address is required' })
      .trim()
      .min(5, 'The address must be at least 5 characters long')
      .max(160, 'The address must be at most 160 characters long'),
    line2: z
      .string()
      .trim()
      .max(160, 'The address must be at most 160 characters long')
      .nullable()
      .optional(),
    city: z
      .string({ error: 'The city is required' })
      .trim()
      .min(2, 'The city must be at least 2 characters long')
      .max(80, 'The city must be at most 80 characters long'),
    state: z
      .string({ error: 'The state is required' })
      .trim()
      .min(2, 'The state must be at least 2 characters long')
      .max(80, 'The state must be at most 80 characters long'),
    postalCode: z
      .string({ error: 'The postal code is required' })
      .trim()
      .min(4, 'The postal code must be at least 4 characters long')
      .max(10, 'The postal code must be at most 10 characters long')
      .regex(
        POSTAL_CODE_PATTERN,
        'The postal code may only contain letters, digits, spaces and dashes',
      ),
    country: z
      .string({ error: 'The country is required' })
      .trim()
      .min(2, 'The country must be at least 2 characters long')
      .max(80, 'The country must be at most 80 characters long'),
  })
  .strict();

/** Razorpay verification fields sent after the Razorpay browser checkout completes. */
export const razorpayVerificationSchema = z
  .object({
    razorpayOrderId: z
      .string({ error: 'The Razorpay order id is required' })
      .trim()
      .min(4, 'Invalid Razorpay order id')
      .max(128, 'Invalid Razorpay order id'),
    razorpayPaymentId: z
      .string({ error: 'The Razorpay payment id is required' })
      .trim()
      .min(4, 'Invalid Razorpay payment id')
      .max(128, 'Invalid Razorpay payment id'),
    razorpaySignature: z
      .string({ error: 'The Razorpay payment signature is required' })
      .trim()
      .min(16, 'Invalid Razorpay payment signature')
      .max(256, 'Invalid Razorpay payment signature'),
  })
  .strict();

/** The body of POST /api/checkout/razorpay/order. */
export const createRazorpayOrderSchema = z
  .object({
    deliveryAddress: deliveryAddressSchema,
  })
  .strict();

/**
 * The body of POST /api/checkout.
 *
 * The schema carries the address and the payment method only: the prices,
 * the totals and the stock are always taken from the database by the API.
 */
export const checkoutSchema = z
  .object({
    deliveryAddress: deliveryAddressSchema,
    paymentMethod: z.enum(PAYMENT_METHOD_VALUES, {
      error: 'The payment method is not supported',
    }),
    razorpay: razorpayVerificationSchema.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.paymentMethod === PAYMENT_METHODS.RAZORPAY && !value.razorpay) {
      ctx.addIssue({
        code: 'custom',
        path: ['razorpay'],
        message: 'Razorpay payment verification details are required for online checkout',
      });
    }
  });

/**
 * The idempotency key of a checkout.
 *
 * The key makes a repeated checkout answer with the order that already
 * exists instead of creating a second one.
 */
export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8, 'The idempotency key must be at least 8 characters long')
  .max(128, 'The idempotency key must be at most 128 characters long')
  .regex(
    /^[A-Za-z0-9_-]+$/,
    'The idempotency key may only contain letters, digits, dashes and underscores',
  );

/** Validates the body of POST /api/cart/items. */
export function parseAddCartItemPayload(payload) {
  const result = addCartItemSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}

/** Validates the body of PATCH /api/cart/items/:medicineId. */
export function parseUpdateCartItemPayload(payload) {
  const result = updateCartItemSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}

/** Validates the body of POST /api/checkout/razorpay/order. */
export function parseCreateRazorpayOrderPayload(
  payload,
) {
  const result = createRazorpayOrderSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}

/** Validates the body of POST /api/checkout. */
export function parseCheckoutPayload(payload) {
  const result = checkoutSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}

/** Validates the idempotency key of a checkout. */
export function parseIdempotencyKey(value) {
  if (value === undefined || value.trim() === '') {
    return undefined;
  }

  const result = idempotencyKeySchema.safeParse(value);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}
