import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { PAYMENT_METHODS, PAYMENT_STATUSES } from '@medicare/shared';

import { createPaymentPlan, verifyRazorpaySignature } from '../src/services/payment.service.js';

describe('payment.service', () => {
  describe('verifyRazorpaySignature', () => {
    const secret = 'rzp_test_secret_example_123456';

    it('accepts a valid HMAC-SHA256 Razorpay signature', () => {
      const orderId = 'order_TestOrder001';
      const paymentId = 'pay_TestPayment001';
      const signature = createHmac('sha256', secret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      expect(
        verifyRazorpaySignature(
          {
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
            razorpaySignature: signature,
          },
          secret,
        ),
      ).toBe(true);
    });

    it('rejects a tampered signature or mismatched order/payment id', () => {
      const orderId = 'order_TestOrder001';
      const paymentId = 'pay_TestPayment001';
      const signature = createHmac('sha256', secret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      expect(
        verifyRazorpaySignature(
          {
            razorpayOrderId: orderId,
            razorpayPaymentId: 'pay_DifferentId',
            razorpaySignature: signature,
          },
          secret,
        ),
      ).toBe(false);

      expect(
        verifyRazorpaySignature(
          {
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
            razorpaySignature: '0'.repeat(64),
          },
          secret,
        ),
      ).toBe(false);
    });
  });

  describe('createPaymentPlan', () => {
    it('creates a pending COD plan and a paid Razorpay plan', () => {
      expect(createPaymentPlan(PAYMENT_METHODS.CASH_ON_DELIVERY)).toEqual({
        method: PAYMENT_METHODS.CASH_ON_DELIVERY,
        status: PAYMENT_STATUSES.PENDING,
        reference: null,
      });

      expect(createPaymentPlan(PAYMENT_METHODS.RAZORPAY, 'pay_123456')).toEqual({
        method: PAYMENT_METHODS.RAZORPAY,
        status: PAYMENT_STATUSES.PAID,
        reference: 'pay_123456',
      });
    });

    it('refuses a Razorpay plan without a verified payment reference', () => {
      expect(() => createPaymentPlan(PAYMENT_METHODS.RAZORPAY)).toThrow(
        /Verified Razorpay payment details are required/,
      );
    });
  });
});
