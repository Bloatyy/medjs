import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

import {
  CSRF_HEADER_NAME,
  USER_ROLES,
} from '@medicare/shared';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { User } from '../src/models/User.js';
import { Medicine } from '../src/models/Medicine.js';
import { Order } from '../src/models/Order.js';
import { Prescription } from '../src/models/Prescription.js';
import { hashPassword } from '../src/services/password.service.js';

const SUITE_URI = process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/medicare-plus-test-dashboard';

describe('Module 7: Admin & Pharmacist Dashboards Integration', () => {
  let app;
  let adminCookie;
  let adminCsrf;
  let pharmacistCookie;
  let customerCookie;
  let pharmacistUserId;

  beforeAll(async () => {
    await connectDatabase(SUITE_URI);
    app = createApp();

    // Clean test database
    await User.deleteMany({ email: /@test-m7\.com$/ });
    await Medicine.deleteMany({ brand: 'M7TestBrand' });
    await Order.deleteMany({ orderNumber: /^M7TEST-/ });
    await Prescription.deleteMany({ originalFileName: /m7-test/ });

    const passwordHash = await hashPassword('ValidPass1234');

    // Create test accounts
    await User.create({
      name: 'Admin Tester',
      email: 'admin@test-m7.com',
      passwordHash,
      role: USER_ROLES.ADMIN,
      isActive: true,
    });

    const pharmUser = await User.create({
      name: 'Pharmacist Tester',
      email: 'pharm@test-m7.com',
      passwordHash,
      role: USER_ROLES.PHARMACIST,
      isActive: true,
    });
    pharmacistUserId = pharmUser._id.toString();

    await User.create({
      name: 'Customer Tester',
      email: 'cust@test-m7.com',
      passwordHash,
      role: USER_ROLES.CUSTOMER,
      isActive: true,
    });

    // Helper to login and get cookies + CSRF
    const login = async (email) => {
      const csrfRes = await request(app).get('/api/auth/csrf');
      const setCookies = csrfRes.headers['set-cookie'];
      const csrfCookie = setCookies?.find((c) => c.startsWith('mc_csrf='));
      const csrfToken = csrfRes.body?.data?.csrfToken;

      const loginRes = await request(app)
        .post('/api/auth/login')
        .set('Cookie', csrfCookie)
        .set(CSRF_HEADER_NAME, csrfToken)
        .send({ email, password: 'ValidPass1234' });

      const loginCookies = loginRes.headers['set-cookie'];
      const sessionCookie = loginCookies?.find((c) => c.startsWith('mc_session='));
      return {
        cookie: `${csrfCookie}; ${sessionCookie}`,
        csrf: csrfToken,
      };
    };

    const adminAuth = await login('admin@test-m7.com');
    adminCookie = adminAuth.cookie;
    adminCsrf = adminAuth.csrf;

    const pharmAuth = await login('pharm@test-m7.com');
    pharmacistCookie = pharmAuth.cookie;

    const custAuth = await login('cust@test-m7.com');
    customerCookie = custAuth.cookie;
  });

  afterAll(async () => {
    await User.deleteMany({ email: /@test-m7\.com$/ });
    await Medicine.deleteMany({ brand: 'M7TestBrand' });
    await Order.deleteMany({ orderNumber: /^M7TEST-/ });
    await Prescription.deleteMany({ originalFileName: /m7-test/ });
    await disconnectDatabase();
  });

  describe('Authorization checks for Dashboards', () => {
    it('customer cannot access admin overview', async () => {
      const res = await request(app)
        .get('/api/admin/overview')
        .set('Cookie', customerCookie);
      expect(res.status).toBe(403);
    });

    it('pharmacist cannot access admin overview or users', async () => {
      const resOverview = await request(app)
        .get('/api/admin/overview')
        .set('Cookie', pharmacistCookie);
      expect(resOverview.status).toBe(403);

      const resUsers = await request(app)
        .get('/api/admin/users')
        .set('Cookie', pharmacistCookie);
      expect(resUsers.status).toBe(403);
    });

    it('customer cannot access pharmacist overview or queue', async () => {
      const resOverview = await request(app)
        .get('/api/pharmacist/overview')
        .set('Cookie', customerCookie);
      expect(resOverview.status).toBe(403);

      const resQueue = await request(app)
        .get('/api/pharmacist/prescriptions')
        .set('Cookie', customerCookie);
      expect(resQueue.status).toBe(403);
    });

    it('admin cannot access pharmacist prescription queue (roles kept distinct)', async () => {
      const res = await request(app)
        .get('/api/pharmacist/prescriptions')
        .set('Cookie', adminCookie);
      expect(res.status).toBe(403);
    });
  });

  describe('Admin overview metrics', () => {
    it('admin can retrieve real database-backed overview metrics', async () => {
      const res = await request(app)
        .get('/api/admin/overview')
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('totalCustomers');
      expect(res.body.data).toHaveProperty('totalPharmacists');
      expect(res.body.data).toHaveProperty('activeMedicines');
      expect(res.body.data).toHaveProperty('lowStockMedicines');
      expect(res.body.data).toHaveProperty('totalOrders');
      expect(res.body.data).toHaveProperty('pendingPrescriptions');
      expect(typeof res.body.data.totalCustomers).toBe('number');
    });
  });

  describe('Admin User & Pharmacist Management', () => {
    it('admin can list users with pagination and filters without leaking password hashes', async () => {
      const res = await request(app)
        .get('/api/admin/users?role=customer')
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.users)).toBe(true);
      expect(res.body.data.pagination).toBeDefined();

      for (const u of res.body.data.users) {
        expect(u).not.toHaveProperty('passwordHash');
        expect(u).not.toHaveProperty('password');
      }
    });

    it('admin can create a pharmacist account securely', async () => {
      const newPharm = {
        name: 'New Staff Pharmacist',
        email: 'staff1@test-m7.com',
        password: 'ValidPassword123',
        phone: '+91 9876543210',
      };

      const res = await request(app)
        .post('/api/admin/users/pharmacist')
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send(newPharm);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe(USER_ROLES.PHARMACIST);
      expect(res.body.data.user.email).toBe('staff1@test-m7.com');
      expect(res.body.data.user).not.toHaveProperty('passwordHash');
    });

    it('rejects duplicate pharmacist email', async () => {
      const res = await request(app)
        .post('/api/admin/users/pharmacist')
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send({
          name: 'Another Pharmacist',
          email: 'staff1@test-m7.com',
          password: 'ValidPassword123',
        });

      expect(res.status).toBe(409);
    });

    it('admin can toggle user isActive status', async () => {
      const res = await request(app)
        .patch(`/api/admin/users/${pharmacistUserId}/status`)
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.user.isActive).toBe(false);

      // Re-enable
      const resReenable = await request(app)
        .patch(`/api/admin/users/${pharmacistUserId}/status`)
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send({ isActive: true });

      expect(resReenable.status).toBe(200);
      expect(resReenable.body.data.user.isActive).toBe(true);
    });
  });

  describe('Admin Medicine and Inventory Management', () => {
    let createdMedId;

    it('admin can create a medicine with strict validation', async () => {
      const medData = {
        name: 'M7 Test Paracetamol 500mg',
        slug: 'm7-test-paracetamol-500mg',
        description: 'Test paracetamol tablets description',
        brand: 'M7TestBrand',
        category: 'prescription',
        price: 50,
        mrp: 60,
        stock: 100,
        requiresPrescription: false,
        dosageForm: 'tablet',
        strength: '500 mg',
        packSize: '10 Tablets',
      };

      const res = await request(app)
        .post('/api/admin/medicines')
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send(medData);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.medicine.slug).toBe('m7-test-paracetamol-500mg');
      createdMedId = res.body.data.medicine.id;
    });

    it('rejects medicine creation when MRP is lower than price', async () => {
      const invalidData = {
        name: 'Invalid Price Medicine',
        slug: 'invalid-price-medicine',
        description: 'Invalid price description',
        brand: 'M7TestBrand',
        category: 'prescription',
        price: 100,
        mrp: 50, // invalid
        stock: 10,
        requiresPrescription: false,
        dosageForm: 'tablet',
      };

      const res = await request(app)
        .post('/api/admin/medicines')
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send(invalidData);

      expect(res.status).toBe(400);
    });

    it('admin can update stock and price with validation', async () => {
      const res = await request(app)
        .patch(`/api/admin/medicines/${createdMedId}/stock`)
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send({ stock: 5, price: 55, mrp: 70 });

      expect(res.status).toBe(200);
      expect(res.body.data.medicine.stock).toBe(5);
      expect(res.body.data.medicine.price).toBe(55);
    });

    it('admin can toggle medicine active status', async () => {
      const res = await request(app)
        .patch(`/api/admin/medicines/${createdMedId}/status`)
        .set('Cookie', adminCookie)
        .set(CSRF_HEADER_NAME, adminCsrf)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.medicine.isActive).toBe(false);
    });
  });

  describe('Admin Reports and Analytics', () => {
    it('admin can access real database-backed reports', async () => {
      const res = await request(app)
        .get('/api/admin/reports')
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ordersByStatus).toBeDefined();
      expect(res.body.data.revenue).toBeDefined();
      expect(res.body.data.revenue).toHaveProperty('paidRevenue');
      expect(res.body.data.revenue).toHaveProperty('unpaidCodRevenue');
      expect(res.body.data.inventorySummary).toBeDefined();
      expect(Array.isArray(res.body.data.bestSellers)).toBe(true);
    });
  });

  describe('Pharmacist Dashboard overview & operations', () => {
    it('pharmacist can access operational dashboard overview', async () => {
      const res = await request(app)
        .get('/api/pharmacist/overview')
        .set('Cookie', pharmacistCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('pendingPrescriptionsCount');
      expect(res.body.data).toHaveProperty('processingOrdersCount');
    });

    it('pharmacist can view staff orders for pharmacy fulfilment', async () => {
      const res = await request(app)
        .get('/api/staff/orders')
        .set('Cookie', pharmacistCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.orders).toBeDefined();
    });
  });
});
