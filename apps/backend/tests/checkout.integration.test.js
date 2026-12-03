import { createHmac } from 'node:crypto';

import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CHECKOUT_IDEMPOTENCY_HEADER,
  CSRF_HEADER_NAME,
  SESSION_COOKIE_NAME,
} from '@medicare/shared';

import { resetEnvCache } from '../src/config/env.js';
import { createSession } from '../src/services/session.service.js';
import { hashPassword } from '../src/services/password.service.js';
import { assertSafeTestDatabase, withTestDatabaseSuffix } from './helpers/testDatabase.js';
import { buildFileKey, createMedicineFixture } from './helpers/commerceFixtures.js';

const TEST_URI = process.env.MONGODB_TEST_URI;

/** The checkout suite owns its own database so the suites never collide. */
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'checkout') : undefined;

const describeIntegration = TEST_URI ? describe : describe.skip;

/** The delivery address every checkout of the suite uses. */
const ADDRESS = {
  fullName: 'Ada Lovelace',
  phone: '+91 80000 00000',
  line1: '12 Example Street',
  line2: null,
  city: 'Bengaluru',
  state: 'Karnataka',
  postalCode: '560001',
  country: 'India',
};

describeIntegration('the checkout against a real MongoDB', () => {
  let app;
  let User;
  let Medicine;
  let Prescription;
  let Order;
  let Cart;
  let AuthSession;

  async function issueCsrfToken() {
    const response = await request(app).get('/api/auth/csrf');
    const setCookie = (response.headers['set-cookie'] ?? []);

    return {
      token: response.body.data.csrfToken,
      cookie: setCookie.map((entry) => entry.split(';')[0]).join('; '),
    };
  }

  function sessionCookieOf(response) {
    const setCookie = (response.headers['set-cookie'] ?? []);
    const entry = setCookie.find((value) => value.startsWith(SESSION_COOKIE_NAME + '='));

    return entry ? (entry.split(';')[0] ?? '') : '';
  }

  /** Registers a customer and returns their cookie and their user id. */
  async function registerCustomer(email) {
    const csrf = await issueCsrfToken();
    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ name: 'Ada Lovelace', email, password: 'correct horse 1234' });

    expect(response.status).toBe(201);

    const user = await User.findOne({ email }).exec();

    return { cookie: sessionCookieOf(response), userId: user?._id.toString() ?? '' };
  }

  /** Creates a staff account and returns its session cookie and its id. */
  async function createStaffSession(role) {
    const passwordHash = await hashPassword('correct horse 1234');
    const user = await User.create({
      name: role === 'pharmacist' ? 'Grace Pharmacist' : 'Alan Administrator',
      email: role + '@example.com',
      passwordHash,
      role,
      isActive: true,
    });
    const session = await createSession(user._id.toString());

    return {
      cookie: SESSION_COOKIE_NAME + '=' + session.token,
      userId: user._id.toString(),
    };
  }

  /** Adds a medicine to the cart of a customer. */
  async function addToCart(cookie, medicineId, quantity = 1) {
    const csrf = await issueCsrfToken();

    return request(app)
      .post('/api/cart/items')
      .set('Cookie', csrf.cookie + '; ' + cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ medicineId, quantity });
  }

  /** Places the order of a customer. */
  async function checkout(
    cookie,
    body = {},
    idempotencyKey,
  ) {
    const csrf = await issueCsrfToken();
    const call = request(app)
      .post('/api/checkout')
      .set('Cookie', csrf.cookie + '; ' + cookie)
      .set(CSRF_HEADER_NAME, csrf.token);

    if (idempotencyKey) {
      call.set(CHECKOUT_IDEMPOTENCY_HEADER, idempotencyKey);
    }

    return call.send({
      deliveryAddress: ADDRESS,
      paymentMethod: 'cod',
      ...body,
    });
  }

  /** Creates a prescription of a customer with the given outcome. */
  async function createPrescription(
    userId,
    status,
    reviewerId,
  ) {
    const prescription = await Prescription.create({
      userId,
      fileKey: buildFileKey(),
      originalFileName: 'prescription.pdf',
      mimeType: 'application/pdf',
      fileSize: 2048,
      status,
      ...(status === 'rejected' ? { rejectionReason: 'The prescription is not legible.' } : {}),
      ...(status === 'approved' && reviewerId
        ? { reviewedBy: reviewerId, reviewedAt: new Date() }
        : {}),
      reviews: [],
    });

    return prescription._id.toString();
  }

  beforeAll(async () => {
    assertSafeTestDatabase(SUITE_URI);

    const { createApp } = await import('../src/app.js');
    const models = await import('../src/models/index.js');

    app = createApp();
    User = models.models.User;
    Medicine = models.models.Medicine;
    Prescription = models.models.Prescription;
    Order = models.models.Order;
    Cart = models.models.Cart;
    AuthSession = models.models.AuthSession;

    await mongoose.connect(SUITE_URI);
    await models.ensureIndexes();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await AuthSession.deleteMany({});
    await Medicine.deleteMany({});
    await Prescription.deleteMany({});
    await Order.deleteMany({});
    await Cart.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /api/checkout/summary', () => {
    it('returns the summary of the cart with the prices of the catalogue', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', price: 120 });

      await addToCart(ada.cookie, medicine.id, 2);

      const response = await request(app).get('/api/checkout/summary').set('Cookie', ada.cookie);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.totals.subtotal).toBe(240);
      expect(response.body.data.totals.total).toBe(240);
      expect(response.body.data.deliveryAddress).toBeNull();
      expect(response.body.data.paymentMethods).toEqual([
        { method: 'cod', label: 'Cash on delivery' },
        { method: 'razorpay', label: 'Online payment (Razorpay)' },
      ]);
      expect(response.body.data.canCheckout).toBe(true);
      expect(response.body.data.issues).toEqual([]);
    });

    it('reports the reasons why a checkout cannot be completed', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Antibiotic',
        requiresPrescription: true,
        stock: 1,
      });

      await addToCart(ada.cookie, medicine.id, 1);

      const response = await request(app).get('/api/checkout/summary').set('Cookie', ada.cookie);

      expect(response.status).toBe(200);
      expect(response.body.data.canCheckout).toBe(false);
      expect(response.body.data.issues[0].code).toBe('PRESCRIPTION_REQUIRED');
      expect(response.body.data.items[0].prescriptionReadiness).toBe('missing');
    });

    it('refuses a pharmacist and an administrator', async () => {
      const pharmacist = await createStaffSession('pharmacist');
      const admin = await createStaffSession('admin');

      const pharmacistResponse = await request(app)
        .get('/api/checkout/summary')
        .set('Cookie', pharmacist.cookie);
      const adminResponse = await request(app)
        .get('/api/checkout/summary')
        .set('Cookie', admin.cookie);

      expect(pharmacistResponse.status).toBe(403);
      expect(adminResponse.status).toBe(403);
    });
  });

  describe('POST /api/checkout', () => {
    it('places the order of a valid cart', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', price: 120 });

      await addToCart(ada.cookie, medicine.id, 2);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(201);
      expect(response.body.data.duplicate).toBe(false);
      expect(response.body.data.order.orderNumber).toMatch(/^MCX-\d{8}-[0-9A-F]{8}$/);
      expect(response.body.data.order.items).toHaveLength(1);
      expect(response.body.data.order.items[0].quantity).toBe(2);
      expect(response.body.data.order.items[0].price).toBe(120);
      expect(response.body.data.order.subtotal).toBe(240);
      expect(response.body.data.order.total).toBe(240);
      expect(response.body.data.order.paymentMethod).toBe('cod');
      expect(response.body.data.order.paymentStatus).toBe('pending');
      expect(response.body.data.order.status).toBe('placed');
      expect(response.body.data.order.deliveryAddress.city).toBe('Bengaluru');

      // The stock was taken out of the catalogue.
      const stored = await Medicine.findById(medicine.id).exec();

      expect(stored?.stock).toBe(8);
    });

    it('empties the cart only after a successful order', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C' });

      await addToCart(ada.cookie, medicine.id, 1);
      await checkout(ada.cookie);

      const cart = await Cart.findOne({}).exec();

      expect(cart?.items).toHaveLength(0);

      const summary = await request(app).get('/api/checkout/summary').set('Cookie', ada.cookie);

      expect(summary.body.data.items).toHaveLength(0);
      expect(summary.body.data.canCheckout).toBe(false);
    });

    it('calculates the prices on the server', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', price: 100 });

      await addToCart(ada.cookie, medicine.id, 2);

      // The price of the catalogue changes after the medicine was added.
      await Medicine.updateOne({ _id: medicine.id }, { $set: { price: 150 } }).exec();

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(201);
      expect(response.body.data.order.subtotal).toBe(300);
      expect(response.body.data.order.items[0].price).toBe(150);
    });

    it('ignores a body that tries to set the price or the total', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', price: 120 });

      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie, { total: 1, items: [] });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('refuses a cart that is empty', async () => {
      const ada = await registerCustomer('ada@example.com');

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('EMPTY_CART');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('refuses a checkout when the stock is not sufficient', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', stock: 2 });

      await addToCart(ada.cookie, medicine.id, 2);

      // Somebody else bought the last units in the meantime.
      await Medicine.updateOne({ _id: medicine.id }, { $set: { stock: 1 } }).exec();

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('INSUFFICIENT_STOCK');
      expect(await Order.countDocuments({})).toBe(0);

      // The cart is untouched, so the customer can change the quantity.
      const cart = await Cart.findOne({}).exec();

      expect(cart?.items).toHaveLength(1);
    });

    it('refuses a checkout when the medicine was taken out of the catalogue', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C' });

      await addToCart(ada.cookie, medicine.id, 1);
      await Medicine.updateOne({ _id: medicine.id }, { $set: { isActive: false } }).exec();

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('MEDICINE_UNAVAILABLE');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('gives the stock back when the checkout fails', async () => {
      const ada = await registerCustomer('ada@example.com');
      const first = await createMedicineFixture(Medicine, { name: 'Vitamin C', stock: 5 });
      const second = await createMedicineFixture(Medicine, { name: 'Vitamin D', stock: 1 });

      await addToCart(ada.cookie, first.id, 2);
      await addToCart(ada.cookie, second.id, 1);

      // The second medicine is gone, so the checkout fails after the first
      // line was already reserved.
      await Medicine.updateOne({ _id: second.id }, { $set: { stock: 0 } }).exec();

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('INSUFFICIENT_STOCK');
      expect(await Order.countDocuments({})).toBe(0);

      const restored = await Medicine.findById(first.id).exec();

      expect(restored?.stock).toBe(5);
    });

    it('refuses a prescription medicine without an approved prescription', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Antibiotic',
        requiresPrescription: true,
      });

      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('PRESCRIPTION_REQUIRED');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('refuses a prescription medicine whose prescription is still waiting', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Antibiotic',
        requiresPrescription: true,
      });

      await createPrescription(ada.userId, 'pending', pharmacist.userId);
      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('PRESCRIPTION_REQUIRED');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('refuses a prescription medicine whose prescription was rejected', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Antibiotic',
        requiresPrescription: true,
      });

      await createPrescription(ada.userId, 'rejected', pharmacist.userId);
      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('PRESCRIPTION_REQUIRED');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('accepts a prescription medicine with an approved prescription', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Antibiotic',
        requiresPrescription: true,
        price: 250,
      });

      const prescriptionId = await createPrescription(ada.userId, 'approved', pharmacist.userId);
      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(201);
      expect(response.body.data.order.items[0].requiresPrescription).toBe(true);
      expect(response.body.data.order.items[0].prescriptionId).toBe(prescriptionId);
      expect(response.body.data.order.total).toBe(250);
    });

    it('needs one approved prescription per prescription medicine', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const first = await createMedicineFixture(Medicine, {
        name: 'Antibiotic A',
        requiresPrescription: true,
      });
      const second = await createMedicineFixture(Medicine, {
        name: 'Antibiotic B',
        requiresPrescription: true,
      });

      await createPrescription(ada.userId, 'approved', pharmacist.userId);
      await addToCart(ada.cookie, first.id, 1);
      await addToCart(ada.cookie, second.id, 1);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('PRESCRIPTION_REQUIRED');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('does not accept the prescription of another customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Antibiotic',
        requiresPrescription: true,
      });

      await createPrescription(grace.userId, 'approved', pharmacist.userId);
      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('PRESCRIPTION_REQUIRED');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('keeps the price of the order when the catalogue changes afterwards', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', price: 120 });

      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie);

      expect(response.status).toBe(201);

      await Medicine.updateOne(
        { _id: medicine.id },
        { $set: { price: 999, name: 'Vitamin C Plus' } },
      ).exec();

      const stored = await Order.findOne({
        orderNumber: response.body.data.order.orderNumber,
      }).exec();

      expect(stored?.items[0]?.price).toBe(120);
      expect(stored?.items[0]?.name).toBe('Vitamin C');
      expect(stored?.total).toBe(120);
    });

    it('does not create a second order for a repeated submission', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C' });

      await addToCart(ada.cookie, medicine.id, 1);

      const key = 'checkout-key-0001';
      const first = await checkout(ada.cookie, {}, key);
      const second = await checkout(ada.cookie, {}, key);

      expect(first.status).toBe(201);
      expect(second.status).toBe(200);
      expect(second.body.data.duplicate).toBe(true);
      expect(second.body.data.order.orderNumber).toBe(first.body.data.order.orderNumber);
      expect(await Order.countDocuments({})).toBe(1);
    });

    it('does not oversell the stock when two customers check out at the same time', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', stock: 1 });

      await addToCart(ada.cookie, medicine.id, 1);
      await addToCart(grace.cookie, medicine.id, 1);

      const [first, second] = await Promise.all([
        checkout(ada.cookie, {}, 'concurrent-key-0001'),
        checkout(grace.cookie, {}, 'concurrent-key-0002'),
      ]);

      const statuses = [first.status, second.status].sort();

      expect(statuses).toEqual([201, 409]);
      expect(await Order.countDocuments({})).toBe(1);

      const stored = await Medicine.findById(medicine.id).exec();

      expect(stored?.stock).toBe(0);
    });

    it('refuses a pharmacist and an administrator', async () => {
      const pharmacist = await createStaffSession('pharmacist');
      const admin = await createStaffSession('admin');

      const pharmacistResponse = await checkout(pharmacist.cookie);
      const adminResponse = await checkout(admin.cookie);

      expect(pharmacistResponse.status).toBe(403);
      expect(adminResponse.status).toBe(403);
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('refuses the request without a CSRF token', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine);

      await addToCart(ada.cookie, medicine.id, 1);

      const response = await request(app)
        .post('/api/checkout')
        .set('Cookie', ada.cookie)
        .send({ deliveryAddress: ADDRESS, paymentMethod: 'cod' });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('CSRF_TOKEN_INVALID');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('refuses an address that is incomplete', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine);

      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie, {
        deliveryAddress: { fullName: 'Ada Lovelace' },
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(await Order.countDocuments({})).toBe(0);
    });

    it('refuses a payment method that is not supported', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine);

      await addToCart(ada.cookie, medicine.id, 1);

      const response = await checkout(ada.cookie, { paymentMethod: 'upi' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(await Order.countDocuments({})).toBe(0);
    });
  });

  describe('GET /api/orders/:orderNumber', () => {
    it('returns the order of the signed-in customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C' });

      await addToCart(ada.cookie, medicine.id, 1);
      const placed = await checkout(ada.cookie);

      const response = await request(app)
        .get('/api/orders/' + placed.body.data.order.orderNumber)
        .set('Cookie', ada.cookie);

      expect(response.status).toBe(200);
      expect(response.body.data.order.orderNumber).toBe(placed.body.data.order.orderNumber);
    });

    it('never shows the order of another customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C' });

      await addToCart(ada.cookie, medicine.id, 1);
      const placed = await checkout(ada.cookie);

      const response = await request(app)
        .get('/api/orders/' + placed.body.data.order.orderNumber)
        .set('Cookie', grace.cookie);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('ORDER_NOT_FOUND');
    });
  });

  describe('Razorpay Test Mode checkout', () => {
    const ORIGINAL_KEY_ID = process.env.RAZORPAY_KEY_ID;
    const ORIGINAL_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
    const TEST_KEY_ID = 'rzp_test_medicare_12345';
    const TEST_KEY_SECRET = 'rzp_test_secret_abcdef123456';

    beforeEach(() => {
      process.env.RAZORPAY_KEY_ID = TEST_KEY_ID;
      process.env.RAZORPAY_KEY_SECRET = TEST_KEY_SECRET;
      resetEnvCache();
    });

    afterEach(() => {
      vi.restoreAllMocks();
      if (ORIGINAL_KEY_ID === undefined) {
        delete process.env.RAZORPAY_KEY_ID;
      } else {
        process.env.RAZORPAY_KEY_ID = ORIGINAL_KEY_ID;
      }
      if (ORIGINAL_KEY_SECRET === undefined) {
        delete process.env.RAZORPAY_KEY_SECRET;
      } else {
        process.env.RAZORPAY_KEY_SECRET = ORIGINAL_KEY_SECRET;
      }
      resetEnvCache();
    });

    it('creates a Razorpay order for verified cart totals and verifies payment on checkout', async () => {
      const ada = await registerCustomer('ada-rzp@example.com');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Zinc Tablets',
        price: 150,
        stock: 10,
      });

      await addToCart(ada.cookie, medicine.id, 2);

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://api.razorpay.com/v1/orders' && init?.method === 'POST') {
          const payload = JSON.parse(String(init.body));
          expect(payload.amount).toBe(30000);
          expect(payload.currency).toBe('INR');
          return new globalThis.Response(
            JSON.stringify({
              id: 'order_TestRzp001',
              amount: payload.amount,
              currency: 'INR',
              status: 'created',
              notes: payload.notes,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url === 'https://api.razorpay.com/v1/orders/order_TestRzp001') {
          return new globalThis.Response(
            JSON.stringify({
              id: 'order_TestRzp001',
              amount: 30000,
              currency: 'INR',
              status: 'paid',
              notes: { userId: ada.userId },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        return new globalThis.Response(null, { status: 404 });
      });

      const csrf1 = await issueCsrfToken();
      const orderCreateRes = await request(app)
        .post('/api/checkout/razorpay/order')
        .set('Cookie', csrf1.cookie + '; ' + ada.cookie)
        .set(CSRF_HEADER_NAME, csrf1.token)
        .send({ deliveryAddress: ADDRESS });

      expect(orderCreateRes.status).toBe(201);
      expect(orderCreateRes.body.data.orderId).toBe('order_TestRzp001');
      expect(orderCreateRes.body.data.keyId).toBe(TEST_KEY_ID);
      expect(orderCreateRes.body.data.amount).toBe(30000);

      const paymentId = 'pay_TestRzp999';
      const validSignature = createHmac('sha256', TEST_KEY_SECRET)
        .update('order_TestRzp001|' + paymentId)
        .digest('hex');

      const placeRes = await checkout(ada.cookie, {
        paymentMethod: 'razorpay',
        razorpay: {
          razorpayOrderId: 'order_TestRzp001',
          razorpayPaymentId: paymentId,
          razorpaySignature: validSignature,
        },
      });

      expect(placeRes.status).toBe(201);
      expect(placeRes.body.data.order.paymentMethod).toBe('razorpay');
      expect(placeRes.body.data.order.paymentStatus).toBe('paid');
      expect(placeRes.body.data.order.paymentReference).toBe(paymentId);
      expect(fetchSpy).toHaveBeenCalledTimes(2);

      const updatedMed = await Medicine.findById(medicine.id).exec();
      expect(updatedMed?.stock).toBe(8);
    });

    it('rejects Razorpay checkout when signature is forged and preserves stock and cart', async () => {
      const ada = await registerCustomer('ada-forged@example.com');
      const medicine = await createMedicineFixture(Medicine, {
        name: 'Paracetamol',
        price: 50,
        stock: 5,
      });

      await addToCart(ada.cookie, medicine.id, 1);

      const placeRes = await checkout(ada.cookie, {
        paymentMethod: 'razorpay',
        razorpay: {
          razorpayOrderId: 'order_Forged001',
          razorpayPaymentId: 'pay_Forged001',
          razorpaySignature: 'f'.repeat(64),
        },
      });

      expect(placeRes.status).toBe(400);
      expect(placeRes.body.error.code).toBe('PAYMENT_VERIFICATION_FAILED');
      expect(await Order.countDocuments({})).toBe(0);
      expect((await Medicine.findById(medicine.id).exec())?.stock).toBe(5);
      expect((await Cart.findOne({ userId: ada.userId }).exec())?.items).toHaveLength(1);
    });

    it('rejects Razorpay checkout when verification fields are omitted', async () => {
      const ada = await registerCustomer('ada-missing-rzp@example.com');
      const medicine = await createMedicineFixture(Medicine, { price: 80, stock: 5 });

      await addToCart(ada.cookie, medicine.id, 1);

      const placeRes = await checkout(ada.cookie, { paymentMethod: 'razorpay' });

      expect(placeRes.status).toBe(400);
      expect(placeRes.body.error.code).toBe('VALIDATION_ERROR');
      expect(await Order.countDocuments({})).toBe(0);
    });
  });
});
