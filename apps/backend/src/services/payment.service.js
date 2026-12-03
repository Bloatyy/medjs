import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_VALUES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '@medicare/shared';

import { getEnv } from '../config/env.js';
import { Order as OrderModel } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

/** Returns true when Razorpay Key ID and Secret are configured in env. */
export function isRazorpayConfigured() {
  const env = getEnv();
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

/** Reads configured Razorpay credentials or throws a clear 503 error. */
function requireRazorpayCredentials() {
  const env = getEnv();

  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(
      503,
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      'Razorpay payment gateway is not configured on this server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    );
  }

  const encoded = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString(
    'base64',
  );

  return {
    keyId: env.RAZORPAY_KEY_ID,
    keySecret: env.RAZORPAY_KEY_SECRET,
    authHeader: `Basic ${encoded}`,
  };
}

/** The payment methods the interface may offer. */
export function listSupportedPaymentMethods() {
  return PAYMENT_METHOD_VALUES.map((method) => ({
    method,
    label: PAYMENT_METHOD_LABELS[method],
  }));
}

/** Creates an official Razorpay Order via Razorpay's Orders API. */
export async function createRazorpayGatewayOrder(params) {
  const { keyId, authHeader } = requireRazorpayCredentials();
  const amountPaise = Math.round(params.amountInr * 100);

  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new ApiError(
      400,
      'INVALID_PAYMENT_AMOUNT',
      'Online payment requires a positive order total.',
    );
  }

  const receipt = `mc_${Date.now().toString(36)}_${randomBytes(4).toString('hex')}`.slice(0, 40);

  let response;
  try {
    response = await fetch(`${RAZORPAY_API_BASE}/orders`, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: { userId: params.userId },
      }),
    });
  } catch {
    throw new ApiError(
      502,
      'PAYMENT_GATEWAY_UNREACHABLE',
      'Could not reach Razorpay to initiate the payment.',
    );
  }

  if (!response.ok) {
    throw new ApiError(
      502,
      'PAYMENT_ORDER_CREATION_FAILED',
      'Razorpay rejected the payment order request. Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    );
  }

  const data = (await response.json());
  if (!data.id || typeof data.amount !== 'number') {
    throw new ApiError(
      502,
      'PAYMENT_GATEWAY_INVALID_RESPONSE',
      'Razorpay returned an unexpected order payload.',
    );
  }

  return {
    keyId,
    orderId: data.id,
    amount: data.amount,
    currency: 'INR',
  };
}

/** Verifies the Razorpay HMAC-SHA256 payment signature in constant time. */
export function verifyRazorpaySignature(
  verification,
  keySecret,
) {
  const payload = `${verification.razorpayOrderId}|${verification.razorpayPaymentId}`;
  const expectedHex = createHmac('sha256', keySecret).update(payload).digest('hex');
  const receivedHex = verification.razorpaySignature.trim().toLowerCase();

  if (expectedHex.length !== receivedHex.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(expectedHex, 'utf8'), Buffer.from(receivedHex, 'utf8'));
}

/**
 * Verifies a completed Razorpay test/live payment before order creation.
 *
 * Checks signature authenticity, unused payment ID, and exact Razorpay order
 * amount + ownership against the server-calculated checkout total.
 */
export async function verifyRazorpayCheckoutPayment(params) {
  const { keySecret, authHeader } = requireRazorpayCredentials();

  if (!verifyRazorpaySignature(params.verification, keySecret)) {
    throw new ApiError(
      400,
      'PAYMENT_VERIFICATION_FAILED',
      'Razorpay payment signature verification failed.',
    );
  }

  const existingPayment = await OrderModel.findOne({
    paymentReference: params.verification.razorpayPaymentId,
  })
    .select('_id')
    .lean()
    .exec();

  if (existingPayment) {
    throw new ApiError(
      409,
      'PAYMENT_ALREADY_CAPTURED',
      'This Razorpay payment has already been applied to an order.',
    );
  }

  let response;
  try {
    response = await fetch(
      `${RAZORPAY_API_BASE}/orders/${encodeURIComponent(params.verification.razorpayOrderId)}`,
      {
        method: 'GET',
        headers: { Authorization: authHeader },
      },
    );
  } catch {
    throw new ApiError(
      502,
      'PAYMENT_GATEWAY_UNREACHABLE',
      'Could not reach Razorpay to confirm the payment amount.',
    );
  }

  if (!response.ok) {
    throw new ApiError(
      400,
      'PAYMENT_VERIFICATION_FAILED',
      'The Razorpay order could not be verified.',
    );
  }

  const orderData = (await response.json());
  const expectedPaise = Math.round(params.expectedAmountInr * 100);

  if (orderData.currency !== 'INR' || orderData.amount !== expectedPaise) {
    throw new ApiError(
      400,
      'PAYMENT_AMOUNT_MISMATCH',
      'Paid amount does not match the current cart total. Please retry checkout.',
    );
  }

  if (orderData.notes?.userId && orderData.notes.userId !== params.userId) {
    throw new ApiError(
      403,
      'PAYMENT_ORDER_MISMATCH',
      'The payment order belongs to a different customer account.',
    );
  }

  return { paymentReference: params.verification.razorpayPaymentId };
}

/** Builds the payment plan of a new order. */
export function createPaymentPlan(
  method,
  paymentReference,
) {
  if (method === PAYMENT_METHODS.RAZORPAY) {
    if (!paymentReference) {
      throw new ApiError(
        400,
        'PAYMENT_VERIFICATION_REQUIRED',
        'Verified Razorpay payment details are required.',
      );
    }

    return {
      method,
      status: PAYMENT_STATUSES.PAID,
      reference: paymentReference,
    };
  }

  return {
    method,
    status: PAYMENT_STATUSES.PENDING,
    reference: null,
  };
}
