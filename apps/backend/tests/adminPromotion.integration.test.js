import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from '@medicare/shared';

import { hashPassword } from '../src/services/password.service.js';
import { promoteUserToAdmin } from '../src/services/adminPromotion.service.js';
import { assertSafeTestDatabase, withTestDatabaseSuffix } from './helpers/testDatabase.js';

const TEST_URI = process.env.MONGODB_TEST_URI;

/** The promotion suite owns its own database so the suites never collide. */
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'promotion') : undefined;

/**
 * These tests exercise the real MongoDB driver.
 *
 * They are skipped unless a dedicated test database is configured, so the
 * ordinary unit test run never depends on a running database.
 */
const describeIntegration = TEST_URI ? describe : describe.skip;

const PASSWORD = 'correct horse 1234';

describeIntegration('the admin promotion against a real MongoDB', () => {
  let app;
  let User;

  /** Creates an account with a known role. */
  async function createAccount(email, role) {
    return User.create({
      name: 'Krish Sharma',
      email,
      passwordHash: await hashPassword(PASSWORD),
      role,
      phone: '+91 90000 00000',
      isActive: true,
    });
  }

  beforeAll(async () => {
    assertSafeTestDatabase(SUITE_URI);

    const { createApp } = await import('../src/app.js');
    const models = await import('../src/models/index.js');

    app = createApp();
    User = models.models.User;

    await mongoose.connect(SUITE_URI);
    await models.ensureIndexes();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  /** A CSRF token together with the cookie that carries it. */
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

  it('promotes a customer account and changes nothing else', async () => {
    const account = await createAccount('krishnasharma262728@gmail.com', 'customer');

    const before = await User.findById(account._id).select('+passwordHash').exec();

    const outcome = await promoteUserToAdmin({
      // The address is normalised, so a different spelling finds the account.
      email: 'KrishnaSharma262728@Gmail.com',
      confirmed: true,
    });

    expect(outcome.status).toBe('promoted');

    const after = await User.findById(account._id).select('+passwordHash').exec();

    expect(after?.role).toBe('admin');
    expect(after?.id).toBe(before?.id);
    expect(after?.name).toBe(before?.name);
    expect(after?.email).toBe(before?.email);
    expect(after?.phone).toBe(before?.phone);
    expect(after?.isActive).toBe(before?.isActive);
    expect(after?.createdAt.toISOString()).toBe(before?.createdAt.toISOString());

    // The password itself is never touched: the stored hash stays the same.
    expect(after?.passwordHash).toBe(before?.passwordHash);
    expect(after?.passwordHash).not.toContain(PASSWORD);
  });

  it('does not touch another account of the pharmacy', async () => {
    const target = await createAccount('krishnasharma262728@gmail.com', 'customer');
    const other = await createAccount('someone.else@example.com', 'customer');

    await promoteUserToAdmin({
      email: 'krishnasharma262728@gmail.com',
      confirmed: true,
    });

    const untouched = await User.findById(other._id).exec();

    expect(untouched?.role).toBe('customer');
    expect((await User.findById(target._id).exec())?.role).toBe('admin');
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);
  });

  it('refuses an address that does not exist', async () => {
    await createAccount('krishnasharma262728@gmail.com', 'customer');

    const outcome = await promoteUserToAdmin({
      email: 'nobody@example.com',
      confirmed: true,
    });

    expect(outcome.status).toBe('account_not_found');
    expect(await User.countDocuments({ role: 'admin' })).toBe(0);
  });

  it('refuses an account that is already an administrator', async () => {
    await createAccount('krishnasharma262728@gmail.com', 'admin');

    const outcome = await promoteUserToAdmin({
      email: 'krishnasharma262728@gmail.com',
      confirmed: true,
    });

    expect(outcome.status).toBe('already_admin');
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);
  });

  it('refuses an account with an unexpected role', async () => {
    await createAccount('krishnasharma262728@gmail.com', 'pharmacist');

    const outcome = await promoteUserToAdmin({
      email: 'krishnasharma262728@gmail.com',
      confirmed: true,
    });

    expect(outcome.status).toBe('unexpected_role');

    if (outcome.status === 'unexpected_role') {
      expect(outcome.role).toBe('pharmacist');
    }

    expect(await User.countDocuments({ role: 'admin' })).toBe(0);
  });

  it('refuses the promotion without an explicit confirmation', async () => {
    await createAccount('krishnasharma262728@gmail.com', 'customer');

    await expect(
      promoteUserToAdmin({ email: 'krishnasharma262728@gmail.com', confirmed: false }),
    ).rejects.toThrow(/not confirmed/);

    expect(await User.countDocuments({ role: 'admin' })).toBe(0);
  });

  it('refuses an address that is not a valid email address', async () => {
    await expect(promoteUserToAdmin({ email: 'not-an-email', confirmed: true })).rejects.toThrow(
      /email address/i,
    );

    expect(await User.countDocuments({ role: 'admin' })).toBe(0);
  });

  it('lets the promoted account sign in and open the account directory', async () => {
    await createAccount('krishnasharma262728@gmail.com', 'customer');

    const before = await issueCsrfToken();

    const refused = await request(app)
      .post('/api/auth/login')
      .set('Cookie', before.cookie)
      .set(CSRF_HEADER_NAME, before.token)
      .send({ email: 'krishnasharma262728@gmail.com', password: PASSWORD });

    expect(refused.status).toBe(200);
    expect(refused.body.data.user.role).toBe('customer');

    const customerToken = sessionTokenOf(refused);

    const customerDirectory = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + customerToken);

    expect(customerDirectory.status).toBe(403);

    await promoteUserToAdmin({
      email: 'krishnasharma262728@gmail.com',
      confirmed: true,
    });

    // The role is read from MongoDB on every request, so the existing session
    // already carries the new role.
    const adminDirectory = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + customerToken);

    expect(adminDirectory.status).toBe(200);
    expect(adminDirectory.body.data.users[0].role).toBe('admin');
  });
});
