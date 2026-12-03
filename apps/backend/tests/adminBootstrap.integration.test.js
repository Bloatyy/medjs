import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from '@medicare/shared';

import { bootstrapAdmin } from '../src/services/adminBootstrap.service.js';
import { assertSafeTestDatabase, withTestDatabaseSuffix } from './helpers/testDatabase.js';

const TEST_URI = process.env.MONGODB_TEST_URI;

/** The administration suite owns its own database so the suites never collide. */
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'admin') : undefined;

/**
 * These tests exercise the real MongoDB driver.
 *
 * They are skipped unless a dedicated test database is configured, so the
 * ordinary unit test run never depends on a running database.
 */
const describeIntegration = TEST_URI ? describe : describe.skip;

const ADMIN_PASSWORD = 'correct horse 1234';

describeIntegration('the administrator bootstrap against a real MongoDB', () => {
  let app;
  let User;
  let AuthSession;

  async function issueCsrfToken() {
    const response = await request(app).get('/api/auth/csrf');
    const setCookie = (response.headers['set-cookie'] ?? []);

    return {
      token: response.body.data.csrfToken,
      cookie: setCookie.map((entry) => entry.split(';')[0]).join('; '),
    };
  }

  /** Reads the raw session token out of a response. */
  function sessionTokenOf(response) {
    const setCookie = (response.headers['set-cookie'] ?? []);
    const entry = setCookie.find((value) => value.startsWith(SESSION_COOKIE_NAME + '='));

    return entry ? decodeURIComponent(entry.split('=')[1]?.split(';')[0] ?? '') : '';
  }

  /** Registers an account through the public endpoint. */
  async function registerCustomer(email) {
    const csrf = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ name: 'Ada Lovelace', email, password: 'correct horse 1234' });
  }

  /** Signs an account in and returns the raw session token. */
  async function signIn(email, password) {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ email, password });

    return sessionTokenOf(response);
  }

  beforeAll(async () => {
    assertSafeTestDatabase(SUITE_URI);

    const { createApp } = await import('../src/app.js');
    const models = await import('../src/models/index.js');

    app = createApp();
    User = models.models.User;
    AuthSession = models.models.AuthSession;

    await mongoose.connect(SUITE_URI);
    await models.ensureIndexes();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await AuthSession.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('creates the first administrator with the admin role and a bcrypt hash', async () => {
    const outcome = await bootstrapAdmin({
      name: 'Site Administrator',
      email: 'Admin@Example.COM',
      password: ADMIN_PASSWORD,
    });

    expect(outcome.status).toBe('created');

    const stored = await User.findOne({ email: 'admin@example.com' })
      .select('+passwordHash')
      .exec();

    expect(stored).not.toBeNull();
    expect(stored?.role).toBe('admin');
    expect(stored?.name).toBe('Site Administrator');
    expect(stored?.isActive).toBe(true);
    expect(stored?.passwordHash).not.toContain(ADMIN_PASSWORD);
    expect(stored?.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('refuses to create a second administrator', async () => {
    await bootstrapAdmin({
      name: 'Site Administrator',
      email: 'admin@example.com',
      password: ADMIN_PASSWORD,
    });

    const second = await bootstrapAdmin({
      name: 'Another Administrator',
      email: 'second@example.com',
      password: ADMIN_PASSWORD,
    });

    expect(second.status).toBe('admin_already_exists');
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);
  });

  it('reports an existing address without creating a duplicate', async () => {
    await registerCustomer('ada@example.com');

    const outcome = await bootstrapAdmin({
      name: 'Site Administrator',
      email: 'ada@example.com',
      password: ADMIN_PASSWORD,
    });

    expect(outcome.status).toBe('email_already_exists');

    const accounts = await User.find({ email: 'ada@example.com' }).exec();

    expect(accounts).toHaveLength(1);
    expect(accounts[0]?.role).toBe('customer');
  });

  it('refuses a password that does not satisfy the password policy', async () => {
    await expect(
      bootstrapAdmin({
        name: 'Site Administrator',
        email: 'admin@example.com',
        password: 'short',
      }),
    ).rejects.toThrow(/password policy/);

    expect(await User.countDocuments({})).toBe(0);
  });

  it('logs the administrator in and reports the role of the session', async () => {
    await bootstrapAdmin({
      name: 'Site Administrator',
      email: 'admin@example.com',
      password: ADMIN_PASSWORD,
    });

    const rawToken = await signIn('admin@example.com', ADMIN_PASSWORD);

    expect(rawToken.length).toBeGreaterThan(20);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + rawToken);

    expect(me.status).toBe(200);
    expect(me.body.data.user.role).toBe('admin');
    expect(me.body.data.user.email).toBe('admin@example.com');
    expect(JSON.stringify(me.body)).not.toContain('passwordHash');
  });

  it('lets the administrator open the account directory', async () => {
    await bootstrapAdmin({
      name: 'Site Administrator',
      email: 'admin@example.com',
      password: ADMIN_PASSWORD,
    });

    const rawToken = await signIn('admin@example.com', ADMIN_PASSWORD);

    const response = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + rawToken);

    expect(response.status).toBe(200);
    expect(response.body.data.users.length).toBeGreaterThan(0);
    expect(response.body.data.users[0].role).toBe('admin');
  });

  it('keeps a customer out of the account directory', async () => {
    await registerCustomer('ada@example.com');

    const rawToken = await signIn('ada@example.com', 'correct horse 1234');

    const response = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + rawToken);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('still signs a customer in', async () => {
    await registerCustomer('ada@example.com');

    const rawToken = await signIn('ada@example.com', 'correct horse 1234');

    expect(rawToken.length).toBeGreaterThan(20);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + rawToken);

    expect(me.status).toBe(200);
    expect(me.body.data.user.role).toBe('customer');
  });

  it('refuses a registration that asks for the administrator role', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Mallory',
        email: 'mallory@example.com',
        password: 'correct horse 1234',
        role: 'admin',
      });

    expect(response.status).toBe(400);
    expect(await User.countDocuments({ role: 'admin' })).toBe(0);
  });
});
