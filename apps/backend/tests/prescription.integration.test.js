import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  CSRF_HEADER_NAME,
  PRESCRIPTION_MAX_FILE_SIZE_BYTES,
  SESSION_COOKIE_NAME,
} from '@medicare/shared';

import { resetEnvCache } from '../src/config/env.js';
import { createSession } from '../src/services/session.service.js';
import { hashPassword } from '../src/services/password.service.js';
import { resetPrescriptionStorage } from '../src/services/storage/index.js';
import { assertSafeTestDatabase, withTestDatabaseSuffix } from './helpers/testDatabase.js';
import { JPEG_FIXTURE, PDF_FIXTURE, PNG_FIXTURE } from './helpers/prescriptionFixtures.js';

const TEST_URI = process.env.MONGODB_TEST_URI;

/** The prescription suite owns its own database so the suites never collide. */
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'prescriptions') : undefined;

/**
 * Every document of this suite is written to an isolated directory in the
 * system temp folder. The production storage directory is never touched.
 */
const STORAGE_DIR = resolve(tmpdir(), 'medicare-plus-prescription-tests-' + String(process.pid));

/**
 * These tests exercise the real MongoDB driver and the real storage adapter.
 *
 * They are skipped unless a dedicated test database is configured, so the
 * ordinary unit test run never depends on a running database.
 */
const describeIntegration = TEST_URI ? describe : describe.skip;

describeIntegration('prescriptions against a real MongoDB', () => {
  let app;
  let User;
  let Prescription;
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
  async function registerCustomer(email, name = 'Ada Lovelace') {
    const csrf = await issueCsrfToken();
    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ name, email, password: 'correct horse 1234' });

    expect(response.status).toBe(201);

    return sessionCookieOf(response);
  }

  /** Creates a staff account and returns its session cookie. */
  async function createStaffSession(role) {
    return (await createStaffAccount(role)).cookie;
  }

  /** Creates a staff account and returns it with its session cookie. */
  async function createStaffAccount(role) {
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
      name: user.name,
    };
  }

  /** Uploads a prescription document. */
  async function uploadPrescription(
    cookie,
    fileName,
    contentType,
    content,
    extraField,
  ) {
    const csrf = await issueCsrfToken();
    const attach = request(app)
      .post('/api/prescriptions')
      .set('Cookie', csrf.cookie + '; ' + cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .attach('file', content, { filename: fileName, contentType });

    if (extraField) {
      attach.field(extraField.name, extraField.value);
    }

    return attach;
  }

  beforeAll(async () => {
    process.env.PRESCRIPTION_STORAGE_DIR = STORAGE_DIR;
    resetEnvCache();
    resetPrescriptionStorage();

    assertSafeTestDatabase(SUITE_URI);

    const { createApp } = await import('../src/app.js');
    const models = await import('../src/models/index.js');

    app = createApp();
    User = models.models.User;
    Prescription = models.models.Prescription;
    AuthSession = models.models.AuthSession;

    await mongoose.connect(SUITE_URI);
    await models.ensureIndexes();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await AuthSession.deleteMany({});
    await Prescription.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await rm(STORAGE_DIR, { recursive: true, force: true });
  });

  describe('POST /api/prescriptions', () => {
    it('stores a PDF and creates a pending prescription', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      expect(response.status).toBe(201);
      expect(response.body.data.prescription.status).toBe('pending');
      expect(response.body.data.prescription.mimeType).toBe('application/pdf');
      expect(response.body.data.prescription.originalFileName).toBe('prescription.pdf');
      expect(response.body.data.prescription.reviewedBy).toBeNull();
      expect(response.body.data.prescription.reviews).toEqual([]);

      // The private storage identifier never leaves the API.
      expect(JSON.stringify(response.body)).not.toContain('fileKey');
      expect(JSON.stringify(response.body)).not.toContain('prescriptions/');
    });

    it('stores a JPEG and a PNG', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const jpeg = await uploadPrescription(cookie, 'scan.jpeg', 'image/jpeg', JPEG_FIXTURE);
      const png = await uploadPrescription(cookie, 'scan.png', 'image/png', PNG_FIXTURE);

      expect(jpeg.status).toBe(201);
      expect(jpeg.body.data.prescription.mimeType).toBe('image/jpeg');
      expect(png.status).toBe(201);
      expect(png.body.data.prescription.mimeType).toBe('image/png');
    });

    it('refuses an upload without a session', async () => {
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .post('/api/prescriptions')
        .set('Cookie', csrf.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .attach('file', PDF_FIXTURE, {
          filename: 'prescription.pdf',
          contentType: 'application/pdf',
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTH_REQUIRED');
    });

    it('refuses an upload without a CSRF token', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await request(app)
        .post('/api/prescriptions')
        .set('Cookie', cookie)
        .attach('file', PDF_FIXTURE, {
          filename: 'prescription.pdf',
          contentType: 'application/pdf',
        });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('refuses an unsupported file extension', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await uploadPrescription(
        cookie,
        'payload.exe',
        'application/pdf',
        PDF_FIXTURE,
      );

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('PRESCRIPTION_FILE_TYPE_UNSUPPORTED');
      expect(await Prescription.countDocuments({})).toBe(0);
    });

    it('refuses a file whose content does not match its type', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        PNG_FIXTURE,
      );

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('PRESCRIPTION_FILE_SIGNATURE_MISMATCH');
      expect(await Prescription.countDocuments({})).toBe(0);
    });

    it('refuses a file that is larger than the maximum', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const oversized = Buffer.concat([
        PDF_FIXTURE,
        Buffer.alloc(PRESCRIPTION_MAX_FILE_SIZE_BYTES, 0x20),
      ]);

      const response = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        oversized,
      );

      expect(response.status).toBe(413);
      expect(response.body.error.code).toBe('PRESCRIPTION_FILE_TOO_LARGE');
      expect(await Prescription.countDocuments({})).toBe(0);
    });

    it('refuses a form that tries to set the owner of the prescription', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
        { name: 'userId', value: '507f1f77bcf86cd799439011' },
      );

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_UPLOAD_FIELD');
      expect(await Prescription.countDocuments({})).toBe(0);
    });
  });

  describe('GET /api/prescriptions/me', () => {
    it('returns only the prescriptions of the signed-in customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');

      await uploadPrescription(ada, 'first.pdf', 'application/pdf', PDF_FIXTURE);
      await uploadPrescription(grace, 'other.pdf', 'application/pdf', PDF_FIXTURE);

      const response = await request(app).get('/api/prescriptions/me').set('Cookie', ada);

      expect(response.status).toBe(200);
      expect(response.body.data.prescriptions).toHaveLength(1);
      expect(response.body.data.prescriptions[0].originalFileName).toBe('first.pdf');
      expect(response.body.data.pagination.totalItems).toBe(1);
    });

    it('sorts the newest prescription first', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const first = await uploadPrescription(cookie, 'first.pdf', 'application/pdf', PDF_FIXTURE);
      const second = await uploadPrescription(cookie, 'second.pdf', 'application/pdf', PDF_FIXTURE);

      const response = await request(app).get('/api/prescriptions/me').set('Cookie', cookie);

      expect(response.body.data.prescriptions.map((item) => item.id)).toEqual([
        second.body.data.prescription.id,
        first.body.data.prescription.id,
      ]);
    });

    it('refuses the request without a session', async () => {
      const response = await request(app).get('/api/prescriptions/me');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/prescriptions/:id', () => {
    it('lets a customer read their own prescription', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const upload = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/prescriptions/' + upload.body.data.prescription.id)
        .set('Cookie', cookie);

      expect(response.status).toBe(200);
      expect(response.body.data.prescription.id).toBe(upload.body.data.prescription.id);
    });

    it('hides the prescription of another customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/prescriptions/' + upload.body.data.prescription.id)
        .set('Cookie', grace);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRESCRIPTION_NOT_FOUND');
    });

    it('rejects a malformed id', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await request(app)
        .get('/api/prescriptions/not-an-object-id')
        .set('Cookie', cookie);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_PRESCRIPTION_ID');
    });

    it('lets a pharmacist read a prescription of a customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/prescriptions/' + upload.body.data.prescription.id)
        .set('Cookie', pharmacist);

      expect(response.status).toBe(200);
    });

    it('does not let an administrator read the prescription of a customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const admin = await createStaffSession('admin');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/prescriptions/' + upload.body.data.prescription.id)
        .set('Cookie', admin);

      // An administrator is never treated as a pharmacist, so the document
      // of another customer is reported as missing.
      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRESCRIPTION_NOT_FOUND');
    });
  });

  describe('GET /api/prescriptions/:id/file', () => {
    it('streams the private document to its owner', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const upload = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/prescriptions/' + upload.body.data.prescription.id + '/file')
        .set('Cookie', cookie);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('application/pdf');
      expect(response.headers['cache-control']).toContain('no-store');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['content-disposition']).toContain('inline');
      expect(Buffer.from(response.body).equals(PDF_FIXTURE)).toBe(true);
    });

    it('refuses the download without a session', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const upload = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app).get(
        '/api/prescriptions/' + upload.body.data.prescription.id + '/file',
      );

      expect(response.status).toBe(401);
    });

    it('refuses the download to another customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/prescriptions/' + upload.body.data.prescription.id + '/file')
        .set('Cookie', grace);

      expect(response.status).toBe(404);
    });

    it('refuses the download to an administrator', async () => {
      const ada = await registerCustomer('ada@example.com');
      const admin = await createStaffSession('admin');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/prescriptions/' + upload.body.data.prescription.id + '/file')
        .set('Cookie', admin);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRESCRIPTION_NOT_FOUND');
    });
  });

  describe('GET /api/pharmacist/prescriptions', () => {
    it('lists the pending prescriptions with the customer details', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      await uploadPrescription(ada, 'prescription.pdf', 'application/pdf', PDF_FIXTURE);

      const response = await request(app)
        .get('/api/pharmacist/prescriptions')
        .set('Cookie', pharmacist);

      expect(response.status).toBe(200);
      expect(response.body.data.prescriptions).toHaveLength(1);
      expect(response.body.data.prescriptions[0].customer.email).toBe('ada@example.com');
      expect(response.body.data.pendingCount).toBe(1);
      expect(JSON.stringify(response.body)).not.toContain('fileKey');
    });

    it('filters the queue by status', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      await uploadPrescription(ada, 'prescription.pdf', 'application/pdf', PDF_FIXTURE);

      const pending = await request(app)
        .get('/api/pharmacist/prescriptions?status=pending')
        .set('Cookie', pharmacist);
      const approved = await request(app)
        .get('/api/pharmacist/prescriptions?status=approved')
        .set('Cookie', pharmacist);

      expect(pending.body.data.prescriptions).toHaveLength(1);
      expect(approved.body.data.prescriptions).toHaveLength(0);
      expect(approved.body.data.pendingCount).toBe(1);
    });

    it('refuses a customer', async () => {
      const cookie = await registerCustomer('ada@example.com');

      const response = await request(app)
        .get('/api/pharmacist/prescriptions')
        .set('Cookie', cookie);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('refuses an administrator', async () => {
      const ada = await registerCustomer('ada@example.com');
      const admin = await createStaffSession('admin');
      await uploadPrescription(ada, 'prescription.pdf', 'application/pdf', PDF_FIXTURE);

      const response = await request(app).get('/api/pharmacist/prescriptions').set('Cookie', admin);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('GET /api/pharmacist/prescriptions/:id', () => {
    it('lets a pharmacist open a prescription of a customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id)
        .set('Cookie', pharmacist);

      expect(response.status).toBe(200);
      expect(response.body.data.prescription.id).toBe(upload.body.data.prescription.id);
    });

    it('refuses an administrator', async () => {
      const ada = await registerCustomer('ada@example.com');
      const admin = await createStaffSession('admin');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .get('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id)
        .set('Cookie', admin);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('PATCH /api/pharmacist/prescriptions/:id/review', () => {
    it('refuses a customer', async () => {
      const cookie = await registerCustomer('ada@example.com');
      const upload = await uploadPrescription(
        cookie,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'approve' });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');

      const stored = await Prescription.findById(upload.body.data.prescription.id).exec();

      expect(stored?.status).toBe('pending');
    });

    it('refuses an administrator', async () => {
      const ada = await registerCustomer('ada@example.com');
      const admin = await createStaffAccount('admin');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + admin.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'approve' });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');

      const stored = await Prescription.findById(upload.body.data.prescription.id).exec();

      expect(stored?.status).toBe('pending');
      expect(stored?.reviewedBy ?? null).toBeNull();
      expect(stored?.reviews).toHaveLength(0);
    });

    it('refuses an anonymous caller', async () => {
      const ada = await registerCustomer('ada@example.com');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'approve' });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTH_REQUIRED');

      const stored = await Prescription.findById(upload.body.data.prescription.id).exec();

      expect(stored?.status).toBe('pending');
      expect(stored?.reviewedBy ?? null).toBeNull();
    });

    it('records the id of the pharmacist who decided', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffAccount('pharmacist');
      const admin = await createStaffAccount('admin');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'approve' });

      expect(response.status).toBe(200);

      const stored = await Prescription.findById(upload.body.data.prescription.id).exec();

      // The reviewer is the real `_id` of the pharmacist account of the
      // session, never an id that the request body could have supplied and
      // never the id of another member of staff.
      expect(stored?.reviewedBy?.toString()).toBe(pharmacist.userId);
      expect(stored?.reviewedBy?.toString()).not.toBe(admin.userId);
      expect(stored?.reviews[0]?.reviewedBy?.toString()).toBe(pharmacist.userId);
      expect(stored?.reviews[0]?.reviewedByName).toBe(pharmacist.name);

      // The response carries the same id, and the payload never carries the
      // password of the reviewer.
      expect(response.body.data.prescription.reviewedBy).toBe(pharmacist.userId);
      expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    });

    it('approves a prescription and records the reviewer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'approve' });

      expect(response.status).toBe(200);
      expect(response.body.data.prescription.status).toBe('approved');
      expect(response.body.data.prescription.rejectionReason).toBeNull();
      expect(response.body.data.prescription.reviewedByName).toBe('Grace Pharmacist');
      expect(response.body.data.prescription.reviews).toHaveLength(1);
      expect(response.body.data.prescription.reviews[0].decision).toBe('approve');

      // The customer sees the new status in their history.
      const history = await request(app).get('/api/prescriptions/me').set('Cookie', ada);

      expect(history.body.data.prescriptions[0].status).toBe('approved');
    });

    it('rejects a prescription and records the reason', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'reject', rejectionReason: 'The prescription is not legible.' });

      expect(response.status).toBe(200);
      expect(response.body.data.prescription.status).toBe('rejected');
      expect(response.body.data.prescription.rejectionReason).toBe(
        'The prescription is not legible.',
      );

      const history = await request(app).get('/api/prescriptions/me').set('Cookie', ada);

      expect(history.body.data.prescriptions[0].rejectionReason).toBe(
        'The prescription is not legible.',
      );
    });

    it('refuses a rejection without a reason', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'reject' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');

      const stored = await Prescription.findById(upload.body.data.prescription.id).exec();

      expect(stored?.status).toBe('pending');
    });

    it('refuses a second review of the same prescription', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );
      const csrf = await issueCsrfToken();

      const first = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'approve' });

      const second = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'reject', rejectionReason: 'A second opinion was requested.' });

      expect(first.status).toBe(200);
      expect(second.status).toBe(409);
      expect(second.body.error.code).toBe('PRESCRIPTION_ALREADY_REVIEWED');

      const stored = await Prescription.findById(upload.body.data.prescription.id).exec();

      expect(stored?.status).toBe('approved');
      expect(stored?.reviews).toHaveLength(1);
    });

    it('refuses a review without a CSRF token', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(
        ada,
        'prescription.pdf',
        'application/pdf',
        PDF_FIXTURE,
      );

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', pharmacist)
        .send({ decision: 'approve' });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('rejects a malformed id', async () => {
      const pharmacist = await createStaffSession('pharmacist');
      const csrf = await issueCsrfToken();

      const response = await request(app)
        .patch('/api/pharmacist/prescriptions/not-an-object-id/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'approve' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_PRESCRIPTION_ID');
    });
  });

  describe('replacement of a rejected prescription', () => {
    it('keeps the history of the prescription that was replaced', async () => {
      const ada = await registerCustomer('ada@example.com');
      const pharmacist = await createStaffSession('pharmacist');
      const upload = await uploadPrescription(ada, 'first.pdf', 'application/pdf', PDF_FIXTURE);
      const csrf = await issueCsrfToken();

      await request(app)
        .patch('/api/pharmacist/prescriptions/' + upload.body.data.prescription.id + '/review')
        .set('Cookie', csrf.cookie + '; ' + pharmacist)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ decision: 'reject', rejectionReason: 'The prescription is not legible.' });

      const replacement = await uploadPrescription(
        ada,
        'second.pdf',
        'application/pdf',
        PDF_FIXTURE,
        { name: 'replacesPrescriptionId', value: upload.body.data.prescription.id },
      );

      expect(replacement.status).toBe(201);
      expect(replacement.body.data.prescription.status).toBe('pending');
      expect(replacement.body.data.prescription.replacesPrescriptionId).toBe(
        upload.body.data.prescription.id,
      );

      // The original keeps its own outcome and its audit trail.
      const original = await Prescription.findById(upload.body.data.prescription.id).exec();

      expect(original?.status).toBe('rejected');
      expect(original?.rejectionReason).toBe('The prescription is not legible.');
      expect(original?.reviews).toHaveLength(1);

      const history = await request(app).get('/api/prescriptions/me').set('Cookie', ada);

      expect(history.body.data.prescriptions).toHaveLength(2);
    });

    it('refuses to replace the prescription of another customer', async () => {
      const ada = await registerCustomer('ada@example.com');
      const grace = await registerCustomer('grace@example.com');
      const upload = await uploadPrescription(ada, 'first.pdf', 'application/pdf', PDF_FIXTURE);

      const response = await uploadPrescription(
        grace,
        'second.pdf',
        'application/pdf',
        PDF_FIXTURE,
        { name: 'replacesPrescriptionId', value: upload.body.data.prescription.id },
      );

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRESCRIPTION_NOT_FOUND');
    });
  });
});
