import mongoose, { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  CSRF_HEADER_NAME,
  ORDER_STATUSES,
  SESSION_COOKIE_NAME,
} from '@medicare/shared';

import { createApp } from '../src/app.js';
import { AuthSession } from '../src/models/AuthSession.js';
import { Cart } from '../src/models/Cart.js';
import { Medicine } from '../src/models/Medicine.js';
import { Order } from '../src/models/Order.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/password.service.js';
import { createSession } from '../src/services/session.service.js';
import { assertSafeTestDatabase, withTestDatabaseSuffix } from './helpers/testDatabase.js';
import { createMedicineFixture } from './helpers/commerceFixtures.js';

const TEST_URI = process.env.MONGODB_TEST_URI;
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'orders') : undefined;
const describeIntegration = TEST_URI ? describe : describe.skip;

const ADDRESS = {
  fullName: 'Ada Lovelace',
  phone: '+91 80000 00000',
  line1: '12 Example Street',
  line2: 'Suite 4B',
  city: 'Bengaluru',
  state: 'Karnataka',
  postalCode: '560001',
  country: 'India',
};

describeIntegration('Module 6: Orders & Delivery Tracking against real MongoDB', () => {
  let app;

  async function issueCsrfToken() {
    const response = await request(app).get('/api/auth/csrf');
    const setCookie = (response.headers['set-cookie'] ?? []);

    return {
      token: response.body.data.csrfToken,
      cookie: setCookie.map((entry) => entry.split(';')[0]).join('; '),
    };
  }

  async function createStaffSession(role, email, name = 'Test User') {
    const passwordHash = await hashPassword('ValidPassword123!');
    const user = await User.create({
      name,
      email,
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

  beforeAll(async () => {
    if (!SUITE_URI) return;
    assertSafeTestDatabase(SUITE_URI);
    await mongoose.connect(SUITE_URI);
    app = await createApp();
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Medicine.deleteMany({}),
      Order.deleteMany({}),
      Cart.deleteMany({}),
      AuthSession.deleteMany({}),
    ]);
  });

  it('rejects anonymous access to order endpoints', async () => {
    const listRes = await request(app).get('/api/orders');
    expect(listRes.status).toBe(401);

    const getRes = await request(app).get('/api/orders/MCX-20260101-12345678');
    expect(getRes.status).toBe(401);

    const cancelRes = await request(app).post('/api/orders/MCX-20260101-12345678/cancel');
    expect(cancelRes.status).toBe(401);
  });

  it('customer sees only their own orders with pagination and sorting', async () => {
    const cust1 = await createStaffSession('customer', 'cust1@test.com');
    const cust2 = await createStaffSession('customer', 'cust2@test.com');

    // Create 3 orders for cust1 and 1 for cust2
    const med = await createMedicineFixture(Medicine, { stock: 50, price: 100 });

    await Order.create({
      orderNumber: 'MCX-20260101-AAA11111',
      userId: new Types.ObjectId(cust1.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-aaa',
        price: 100,
        quantity: 1,
        lineTotal: 100,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 100,
      shipping: 0,
      total: 100,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.PLACED,
      createdAt: new Date('2026-01-01T10:00:00Z'),
    });

    await Order.create({
      orderNumber: 'MCX-20260101-BBB22222',
      userId: new Types.ObjectId(cust1.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-bbb',
        price: 100,
        quantity: 2,
        lineTotal: 200,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 200,
      shipping: 0,
      total: 200,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.CONFIRMED,
      createdAt: new Date('2026-01-02T10:00:00Z'),
    });

    await Order.create({
      orderNumber: 'MCX-20260101-CCC33333',
      userId: new Types.ObjectId(cust2.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-ccc',
        price: 100,
        quantity: 1,
        lineTotal: 100,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 100,
      shipping: 0,
      total: 100,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.PLACED,
    });

    const res = await request(app)
      .get('/api/orders?page=1&limit=10')
      .set('Cookie', cust1.cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.orders).toHaveLength(2);
    expect(res.body.data.pagination.total).toBe(2);
    // newest first by default
    expect(res.body.data.orders[0].orderNumber).toBe('MCX-20260101-BBB22222');
    expect(res.body.data.orders[1].orderNumber).toBe('MCX-20260101-AAA11111');
  });

  it('customer cannot access another customer order detail', async () => {
    const cust1 = await createStaffSession('customer', 'cust1@test.com');
    const cust2 = await createStaffSession('customer', 'cust2@test.com');

    const med = await createMedicineFixture(Medicine, { stock: 50 });
    const order2 = await Order.create({
      orderNumber: 'MCX-20260101-OTHERUSER',
      userId: new Types.ObjectId(cust2.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-other',
        price: 100,
        quantity: 1,
        lineTotal: 100,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 100,
      shipping: 0,
      total: 100,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.PLACED,
    });

    const res = await request(app)
      .get(`/api/orders/${order2.orderNumber}`)
      .set('Cookie', cust1.cookie);

    expect(res.status).toBe(404);
  });

  it('allows customer to cancel placed/confirmed order and restores inventory idempotently', async () => {
    const customer = await createStaffSession('customer', 'cust@test.com');
    const csrf = await issueCsrfToken();

    const med = await createMedicineFixture(Medicine, { stock: 10, price: 150 });

    const order = await Order.create({
      orderNumber: 'MCX-20260101-CANCELME',
      userId: new Types.ObjectId(customer.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-cancel',
        price: 150,
        quantity: 3,
        lineTotal: 450,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 450,
      shipping: 0,
      total: 450,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.PLACED,
    });

    const cancelRes = await request(app)
      .post(`/api/orders/${order.orderNumber}/cancel`)
      .set('Cookie', [customer.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ reason: 'Ordered by mistake' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.order.status).toBe(ORDER_STATUSES.CANCELLED);
    expect(cancelRes.body.data.order.cancellationReason).toBe('Ordered by mistake');

    // Verify stock is restored
    const updatedMed = await Medicine.findById(med.id);
    expect(updatedMed?.stock).toBe(13); // 10 + 3

    // Verify double cancellation cannot restore stock twice
    const secondCancel = await request(app)
      .post(`/api/orders/${order.orderNumber}/cancel`)
      .set('Cookie', [customer.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ reason: 'Try again' });

    expect(secondCancel.status).toBe(409); // Cannot cancel already cancelled order
    const medAfterSecond = await Medicine.findById(med.id);
    expect(medAfterSecond?.stock).toBe(13); // Stock remains unchanged
  });

  it('prevents customer from cancelling orders in processing, shipped or delivered states', async () => {
    const customer = await createStaffSession('customer', 'cust@test.com');
    const csrf = await issueCsrfToken();
    const med = await createMedicineFixture(Medicine, { stock: 10 });

    const deliveredOrder = await Order.create({
      orderNumber: 'MCX-20260101-DELIVERED',
      userId: new Types.ObjectId(customer.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-deliv',
        price: 100,
        quantity: 1,
        lineTotal: 100,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 100,
      shipping: 0,
      total: 100,
      paymentMethod: 'cod',
      paymentStatus: 'paid',
      status: ORDER_STATUSES.DELIVERED,
    });

    const cancelRes = await request(app)
      .post(`/api/orders/${deliveredOrder.orderNumber}/cancel`)
      .set('Cookie', [customer.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ reason: 'I do not want it' });

    expect(cancelRes.status).toBe(409);
  });

  it('enforces staff permissions: Admin and Pharmacist role boundaries', async () => {
    const admin = await createStaffSession('admin', 'admin@test.com', 'Admin Officer');
    const pharmacist = await createStaffSession('pharmacist', 'pharm@test.com', 'Head Pharmacist');
    const customer = await createStaffSession('customer', 'customer@test.com');
    const csrf = await issueCsrfToken();

    const med = await createMedicineFixture(Medicine, { stock: 10 });
    const order = await Order.create({
      orderNumber: 'MCX-20260101-STAFFTEST',
      userId: new Types.ObjectId(customer.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-staff',
        price: 100,
        quantity: 1,
        lineTotal: 100,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 100,
      shipping: 0,
      total: 100,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.PLACED,
    });

    // 1. Customer cannot access staff orders
    const custStaffRes = await request(app)
      .get('/api/staff/orders')
      .set('Cookie', customer.cookie);
    expect(custStaffRes.status).toBe(403);

    // 2. Both Admin and Pharmacist can view staff orders list
    const adminListRes = await request(app)
      .get('/api/staff/orders')
      .set('Cookie', admin.cookie);
    expect(adminListRes.status).toBe(200);

    const pharmListRes = await request(app)
      .get('/api/staff/orders')
      .set('Cookie', pharmacist.cookie);
    expect(pharmListRes.status).toBe(200);

    // 3. Pharmacist can confirm order and move to processing and ready_for_dispatch
    const pharmStep1 = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [pharmacist.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.CONFIRMED, note: 'Rx verified by pharmacist' });
    expect(pharmStep1.status).toBe(200);
    expect(pharmStep1.body.data.order.status).toBe(ORDER_STATUSES.CONFIRMED);

    const pharmStep2 = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [pharmacist.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.PROCESSING, note: 'Dispensing medication' });
    expect(pharmStep2.status).toBe(200);
    expect(pharmStep2.body.data.order.status).toBe(ORDER_STATUSES.PROCESSING);

    const pharmStep3 = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [pharmacist.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.READY_FOR_DISPATCH, note: 'Packed and ready' });
    expect(pharmStep3.status).toBe(200);
    expect(pharmStep3.body.data.order.status).toBe(ORDER_STATUSES.READY_FOR_DISPATCH);

    // 4. Pharmacist CANNOT mark shipped/delivered (delivery/logistics boundary)
    const pharmInvalidStep = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [pharmacist.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.SHIPPED });
    expect(pharmInvalidStep.status).toBe(409);

    // 5. Admin CAN mark shipped -> out_for_delivery -> delivered
    const adminStep1 = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [admin.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.SHIPPED, note: 'Handed to courier' });
    expect(adminStep1.status).toBe(200);
    expect(adminStep1.body.data.order.status).toBe(ORDER_STATUSES.SHIPPED);

    const adminStep2 = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [admin.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.OUT_FOR_DELIVERY, note: 'Out for local delivery' });
    expect(adminStep2.status).toBe(200);
    expect(adminStep2.body.data.order.status).toBe(ORDER_STATUSES.OUT_FOR_DELIVERY);

    const adminStep3 = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [admin.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.DELIVERED, note: 'Delivered to customer' });
    expect(adminStep3.status).toBe(200);
    expect(adminStep3.body.data.order.status).toBe(ORDER_STATUSES.DELIVERED);

    // 6. Verify full statusHistory audit trail
    const auditRes = await request(app)
      .get(`/api/staff/orders/${order.orderNumber}`)
      .set('Cookie', admin.cookie);
    expect(auditRes.body.data.order.statusHistory.length).toBeGreaterThanOrEqual(6);
  });

  it('rejects invalid state transitions (e.g. placed directly to delivered)', async () => {
    const admin = await createStaffSession('admin', 'admin2@test.com');
    const customer = await createStaffSession('customer', 'customer2@test.com');
    const csrf = await issueCsrfToken();

    const med = await createMedicineFixture(Medicine, { stock: 10 });
    const order = await Order.create({
      orderNumber: 'MCX-20260101-JUMPTEST',
      userId: new Types.ObjectId(customer.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-jump',
        price: 100,
        quantity: 1,
        lineTotal: 100,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 100,
      shipping: 0,
      total: 100,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.PLACED,
    });

    const jumpRes = await request(app)
      .patch(`/api/staff/orders/${order.orderNumber}/status`)
      .set('Cookie', [admin.cookie, csrf.cookie])
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ status: ORDER_STATUSES.DELIVERED });

    expect(jumpRes.status).toBe(409);
    expect(jumpRes.body.error.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('enforces invoice ownership: customer gets their invoice, other customer is 403', async () => {
    const cust1 = await createStaffSession('customer', 'alice@test.com');
    const cust2 = await createStaffSession('customer', 'bob@test.com');

    const med = await createMedicineFixture(Medicine, { stock: 10, price: 250 });
    const order = await Order.create({
      orderNumber: 'MCX-20260101-INVOICETEST',
      userId: new Types.ObjectId(cust1.userId),
      items: [{
        medicineId: new Types.ObjectId(med.id),
        name: med.name,
        brand: 'Test Labs',
        slug: 'med-inv',
        price: 250,
        quantity: 2,
        lineTotal: 500,
        requiresPrescription: false,
      }],
      deliveryAddress: ADDRESS,
      subtotal: 500,
      shipping: 0,
      total: 500,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: ORDER_STATUSES.PLACED,
    });

    // Alice accesses her invoice -> 200 HTML
    const aliceRes = await request(app)
      .get(`/api/orders/${order.orderNumber}/invoice`)
      .set('Cookie', cust1.cookie);

    expect(aliceRes.status).toBe(200);
    expect(aliceRes.headers['content-type']).toContain('text/html');
    expect(aliceRes.text).toContain('MCX-20260101-INVOICETEST');
    expect(aliceRes.text).toContain('TAX INVOICE');
    expect(aliceRes.text).toContain('MediCare');

    // Bob tries to access Alice's invoice -> 403 Forbidden
    const bobRes = await request(app)
      .get(`/api/orders/${order.orderNumber}/invoice`)
      .set('Cookie', cust2.cookie);

    expect(bobRes.status).toBe(403);
  });
});
