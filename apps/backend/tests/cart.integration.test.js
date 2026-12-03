import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from '@medicare/shared';

import { createSession } from '../src/services/session.service.js';
import { hashPassword } from '../src/services/password.service.js';
import { assertSafeTestDatabase, withTestDatabaseSuffix } from './helpers/testDatabase.js';
import { createMedicineFixture } from './helpers/commerceFixtures.js';

const TEST_URI = process.env.MONGODB_TEST_URI;

/** The cart suite owns its own database so the suites never collide. */
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'cart') : undefined;

/**
 * These tests exercise the real MongoDB driver.
 *
 * They are skipped unless a dedicated test database is configured, so the
 * ordinary unit test run never depends on a running database.
 */
const describeIntegration = TEST_URI ? describe : describe.skip;

describeIntegration('the cart against a real MongoDB', () => {
  let app;
  let User;
  let Medicine;
  let Cart;
  let AuthSession;

  /** Requests a CSRF token the way the front ends do. */
  async function issueCsrfToken() {
    const response = await request(app).get('/api/auth/csrf');
    const setCookie = (response.headers['set-cookie'] ?? []);

    return {
      token: response.body.data.csrfToken,
      cookie: setCookie.map((entry) => entry.split(';')[0]).join('; '),
    };
  }

  /** Reads the raw session cookie out of a response. */
  function sessionCookieOf(response) {
    const setCookie = (response.headers['set-cookie'] ?? []);
    const entry = setCookie.find((value) => value.startsWith(SESSION_COOKIE_NAME + '='));

    return entry ? (entry.split(';')[0] ?? '') : '';
  }

  /** Registers a customer and returns their session cookie. */
  async function registerCustomer(email) {
    const csrf = await issueCsrfToken();
    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ name: 'Ada Lovelace', email, password: 'correct horse 1234' });

    expect(response.status).toBe(201);

    return sessionCookieOf(response);
  }

  /** Creates a staff account and returns its session cookie. */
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

    return SESSION_COOKIE_NAME + '=' + session.token;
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

  beforeAll(async () => {
    assertSafeTestDatabase(SUITE_URI);

    const { createApp } = await import('../src/app.js');
    const models = await import('../src/models/index.js');

    app = createApp();
    User = models.models.User;
    Medicine = models.models.Medicine;
    Cart = models.models.Cart;
    AuthSession = models.models.AuthSession;

    await mongoose.connect(SUITE_URI);
    await models.ensureIndexes();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await AuthSession.deleteMany({});
    await Medicine.deleteMany({});
    await Cart.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /api/cart', () => {
    it('returns an empty cart for a customer without one', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await request(app).get('/api/cart').set('Cookie', cookie);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toEqual([]);
      expect(response.body.data.totals).toEqual({
        itemCount: 0,
        subtotal: 0,
        shipping: 0,
        total: 0,
      });
    });

    it('refuses an anonymous visitor', async () => {
      const response = await request(app).get('/api/cart');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTH_REQUIRED');
    });

    it('refuses a pharmacist and an administrator', async () => {
      const pharmacist = await createStaffSession('pharmacist');
      const admin = await createStaffSession('admin');

      const pharmacistResponse = await request(app).get('/api/cart').set('Cookie', pharmacist);
      const adminResponse = await request(app).get('/api/cart').set('Cookie', admin);

      expect(pharmacistResponse.status).toBe(403);
      expect(pharmacistResponse.body.error.code).toBe('FORBIDDEN');
      expect(adminResponse.status).toBe(403);
      expect(adminResponse.body.error.code).toBe('FORBIDDEN');
    });

    it('never shows the cart of another customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C' });

      await addToCart(ada, medicine.id, 2);

      const response = await request(app).get('/api/cart').set('Cookie', grace);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toHaveLength(0);

      // Only the cart of Ada holds the medicine; the cart of Grace is empty.
      const carts = await Cart.find({}).exec();

      expect(carts.filter((cart) => cart.items.length > 0)).toHaveLength(1);
    });
  });

  describe('POST /api/cart/items', () => {
    it('adds a medicine with the current price of the catalogue', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { name: 'Vitamin C', price: 120 });

      const response = await addToCart(cookie, medicine.id, 2);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].medicineId).toBe(medicine.id);
      expect(response.body.data.items[0].quantity).toBe(2);
      expect(response.body.data.items[0].price).toBe(120);
      expect(response.body.data.items[0].lineTotal).toBe(240);
      expect(response.body.data.totals.subtotal).toBe(240);
      expect(response.body.data.totals.itemCount).toBe(2);
    });

    it('raises the quantity of a medicine that is already in the cart', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { stock: 10 });

      await addToCart(cookie, medicine.id, 1);
      const response = await addToCart(cookie, medicine.id, 2);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].quantity).toBe(3);
      expect(await Cart.countDocuments({})).toBe(1);
    });

    it('refuses a quantity beyond the available stock', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { stock: 2 });

      const response = await addToCart(cookie, medicine.id, 5);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('CART_QUANTITY_EXCEEDED');
      expect(await Cart.countDocuments({})).toBe(0);
    });

    it('refuses a medicine that does not exist', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await addToCart(cookie, '507f1f77bcf86cd799439011', 1);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('MEDICINE_NOT_FOUND');
    });

    it('refuses a medicine that was taken out of the catalogue', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { isActive: false });

      const response = await addToCart(cookie, medicine.id, 1);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('MEDICINE_NOT_FOUND');
    });

    it('refuses a malformed medicine id', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await addToCart(cookie, 'not-an-object-id', 1);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('refuses a quantity that is not a positive whole number', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine);

      const zero = await addToCart(cookie, medicine.id, 0);
      const negative = await addToCart(cookie, medicine.id, -2);

      expect(zero.status).toBe(400);
      expect(negative.status).toBe(400);
      expect(await Cart.countDocuments({})).toBe(0);
    });

    it('ignores a body that tries to smuggle a price into the cart', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { price: 120 });
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .post('/api/cart/items')
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ medicineId: medicine.id, quantity: 1, price: 1 });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(await Cart.countDocuments({})).toBe(0);
    });

    it('refuses the request without a CSRF token', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine);

      const response = await request(app)
        .post('/api/cart/items')
        .set('Cookie', cookie)
        .send({ medicineId: medicine.id, quantity: 1 });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('refuses a body that is not valid JSON', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .post('/api/cart/items')
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .set('Content-Type', 'application/json')
        .send('{"medicineId":');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(await Cart.countDocuments({})).toBe(0);
    });

    it('refuses an anonymous visitor', async () => {
      const medicine = await createMedicineFixture(Medicine);
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .post('/api/cart/items')
        .set('Cookie', csrf.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ medicineId: medicine.id, quantity: 1 });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTH_REQUIRED');
    });
  });

  describe('PATCH /api/cart/items/:medicineId', () => {
    it('changes the quantity of a line', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { stock: 10, price: 50 });
      await addToCart(cookie, medicine.id, 1);

      const csrf = await issueCsrfToken();
      const response = await request(app)
        .patch('/api/cart/items/' + medicine.id)
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ quantity: 4 });

      expect(response.status).toBe(200);
      expect(response.body.data.items[0].quantity).toBe(4);
      expect(response.body.data.totals.subtotal).toBe(200);
    });

    it('refuses a quantity beyond the available stock', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine, { stock: 3 });
      await addToCart(cookie, medicine.id, 1);

      const csrf = await issueCsrfToken();
      const response = await request(app)
        .patch('/api/cart/items/' + medicine.id)
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ quantity: 9 });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('CART_QUANTITY_EXCEEDED');

      const cart = await Cart.findOne({}).exec();

      expect(cart?.items[0]?.quantity).toBe(1);
    });

    it('refuses a medicine that is not in the cart', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine);

      const csrf = await issueCsrfToken();
      const response = await request(app)
        .patch('/api/cart/items/' + medicine.id)
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ quantity: 2 });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('CART_ITEM_NOT_FOUND');
    });
  });

  describe('DELETE /api/cart/items/:medicineId', () => {
    it('removes one medicine', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const first = await createMedicineFixture(Medicine, { name: 'Vitamin C' });
      const second = await createMedicineFixture(Medicine, { name: 'Vitamin D' });

      await addToCart(cookie, first.id, 1);
      await addToCart(cookie, second.id, 1);

      const csrf = await issueCsrfToken();
      const response = await request(app)
        .delete('/api/cart/items/' + first.id)
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].medicineId).toBe(second.id);
    });
  });

  describe('DELETE /api/cart', () => {
    it('empties the cart', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const medicine = await createMedicineFixture(Medicine);

      await addToCart(cookie, medicine.id, 2);

      const csrf = await issueCsrfToken();
      const response = await request(app)
        .delete('/api/cart')
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toEqual([]);

      const cart = await Cart.findOne({}).exec();

      expect(cart?.items).toHaveLength(0);
    });
  });
});
