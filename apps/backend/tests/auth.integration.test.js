import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from '@medicare/shared';

import { hashSessionToken } from '../src/services/session.service.js';
import { assertSafeTestDatabase, withTestDatabaseSuffix } from './helpers/testDatabase.js';

const TEST_URI = process.env.MONGODB_TEST_URI;

/** The authentication suite owns its own database so the suites never collide. */
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'auth') : undefined;

/**
 * These tests exercise the real MongoDB driver.
 *
 * They are skipped unless a dedicated test database is configured, so the
 * ordinary unit test run never depends on a running database.
 */
const describeIntegration = TEST_URI ? describe : describe.skip;

describeIntegration('authentication against a real MongoDB', () => {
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

  it('registers an account, hashes the password and hides the hash', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('customer');
    expect(response.body.data.user.email).toBe('ada@example.com');
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');

    const stored = await User.findOne({ email: 'ada@example.com' }).select('+passwordHash').exec();

    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).not.toContain('correct horse 1234');
    expect(stored?.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('normalises the email address of a registration', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'Ada@Example.COM',
        password: 'correct horse 1234',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('ada@example.com');
  });

  it('refuses a duplicate email address', async () => {
    const first = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', first.cookie)
      .set(CSRF_HEADER_NAME, first.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    const second = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', second.cookie)
      .set(CSRF_HEADER_NAME, second.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ADA@example.com',
        password: 'correct horse 1234',
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
  });

  it('logs in, stores only the hash of the session token and reads the session back', async () => {
    const csrf = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    const login = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Cookie', login.cookie)
      .set(CSRF_HEADER_NAME, login.token)
      .send({ email: 'ada@example.com', password: 'correct horse 1234' });

    expect(response.status).toBe(200);

    const rawToken = sessionTokenOf(response);

    expect(rawToken.length).toBeGreaterThan(20);
    expect(JSON.stringify(response.body)).not.toContain(rawToken);

    const sessions = await AuthSession.find({}).exec();

    // The registration and the login each open their own session.
    expect(sessions).toHaveLength(2);
    expect(sessions.every((session) => session.tokenHash !== rawToken)).toBe(true);
    expect(
      sessions.some((session) => session.tokenHash === hashSessionToken(rawToken)),
    ).toBe(true);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + rawToken);

    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('ada@example.com');
  });

  it('refuses a wrong password with the same message as an unknown address', async () => {
    const csrf = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    const wrongPassword = await issueCsrfToken();
    const unknownAddress = await issueCsrfToken();

    const first = await request(app)
      .post('/api/auth/login')
      .set('Cookie', wrongPassword.cookie)
      .set(CSRF_HEADER_NAME, wrongPassword.token)
      .send({ email: 'ada@example.com', password: 'wrong horse 1234' });

    const second = await request(app)
      .post('/api/auth/login')
      .set('Cookie', unknownAddress.cookie)
      .set(CSRF_HEADER_NAME, unknownAddress.token)
      .send({ email: 'nobody@example.com', password: 'wrong horse 1234' });

    expect(first.status).toBe(401);
    expect(second.status).toBe(401);
    expect(first.body.error.message).toBe(second.body.error.message);
  });

  it('refuses to sign in an inactive account', async () => {
    const csrf = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    await User.updateOne({ email: 'ada@example.com' }, { $set: { isActive: false } }).exec();

    const login = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Cookie', login.cookie)
      .set(CSRF_HEADER_NAME, login.token)
      .send({ email: 'ada@example.com', password: 'correct horse 1234' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('ACCOUNT_INACTIVE');
  });

  it('invalidates the session on the server when the account logs out', async () => {
    const csrf = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    const rawToken = sessionTokenOf(
      await request(app)
        .post('/api/auth/login')
        .set('Cookie', csrf.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ email: 'ada@example.com', password: 'correct horse 1234' }),
    );

    const logout = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', logout.cookie + '; ' + SESSION_COOKIE_NAME + '=' + rawToken)
      .set(CSRF_HEADER_NAME, logout.token);

    expect(response.status).toBe(200);
    expect(await AuthSession.countDocuments({ tokenHash: hashSessionToken(rawToken) })).toBe(0);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + rawToken);

    expect(me.status).toBe(401);
  });

  it('updates the permitted profile fields only', async () => {
    const csrf = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    const rawToken = sessionTokenOf(
      await request(app)
        .post('/api/auth/login')
        .set('Cookie', csrf.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ email: 'ada@example.com', password: 'correct horse 1234' }),
    );

    const update = await issueCsrfToken();

    const response = await request(app)
      .patch('/api/users/me')
      .set('Cookie', update.cookie + '; ' + SESSION_COOKIE_NAME + '=' + rawToken)
      .set(CSRF_HEADER_NAME, update.token)
      .send({ name: 'Ada King', phone: '+91 90000 00000' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.name).toBe('Ada King');
    expect(response.body.data.user.phone).toBe('+91 90000 00000');
    expect(response.body.data.user.role).toBe('customer');

    const refused = await request(app)
      .patch('/api/users/me')
      .set('Cookie', update.cookie + '; ' + SESSION_COOKIE_NAME + '=' + rawToken)
      .set(CSRF_HEADER_NAME, update.token)
      .send({ role: 'admin' });

    expect(refused.status).toBe(400);

    const stored = await User.findOne({ email: 'ada@example.com' }).exec();

    expect(stored?.role).toBe('customer');
  });

  it('keeps a customer out of the administrative directory', async () => {
    const csrf = await issueCsrfToken();

    await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    const rawToken = sessionTokenOf(
      await request(app)
        .post('/api/auth/login')
        .set('Cookie', csrf.cookie)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send({ email: 'ada@example.com', password: 'correct horse 1234' }),
    );

    const response = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + rawToken);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });
});
