import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from '@medicare/shared';

vi.mock('../src/config/database.js', async (importOriginal) => {
  const actual = await importOriginal();

  return { ...actual, isDatabaseConnected: () => true };
});

vi.mock('../src/services/auth.service.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    registerUser: vi.fn(),
    authenticateUser: vi.fn(),
    findUserById: vi.fn(),
    updateUserProfile: vi.fn(),
    listUsers: vi.fn(),
  };
});

vi.mock('../src/services/session.service.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    createSession: vi.fn(),
    deleteSessionByToken: vi.fn(),
    findSessionByToken: vi.fn(),
  };
});

const { createApp } = await import('../src/app.js');
const authService = await import('../src/services/auth.service.js');
const sessionService = await import('../src/services/session.service.js');
const { ApiError } = await import('../src/utils/ApiError.js');

const app = createApp();

const SESSION_TOKEN = 'server-side-session-token';

const PUBLIC_USER = {
  id: '507f1f77bcf86cd799439011',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+91 80000 00000',
  role: 'customer',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

/** Builds a document the service layer can convert into a public user. */
function fakeUserDocument(overrides = {}) {
  return {
    _id: { toString: () => PUBLIC_USER.id },
    name: PUBLIC_USER.name,
    email: PUBLIC_USER.email,
    phone: PUBLIC_USER.phone,
    role: PUBLIC_USER.role,
    isActive: PUBLIC_USER.isActive,
    createdAt: new Date(PUBLIC_USER.createdAt),
    updatedAt: new Date(PUBLIC_USER.updatedAt),
    ...overrides,
  };
}

/** Requests a CSRF token the way the front ends do. */
async function issueCsrfToken() {
  const response = await request(app).get('/api/auth/csrf');
  const setCookie = (response.headers['set-cookie'] ?? []);

  return {
    token: response.body.data.csrfToken,
    cookie: setCookie.map((entry) => entry.split(';')[0]).join('; '),
  };
}

/** Reads the session cookie out of a response. */
function sessionCookieOf(response) {
  const setCookie = (response.headers['set-cookie'] ?? []);
  const entry = setCookie.find((value) => value.startsWith(SESSION_COOKIE_NAME + '='));

  return entry ? (entry.split(';')[0] ?? '') : '';
}

beforeEach(() => {
  vi.clearAllMocks();

  vi.mocked(authService.registerUser).mockResolvedValue(PUBLIC_USER);
  vi.mocked(authService.authenticateUser).mockResolvedValue(PUBLIC_USER);
  vi.mocked(authService.findUserById).mockResolvedValue(
    fakeUserDocument(),
  );
  vi.mocked(authService.updateUserProfile).mockResolvedValue({
    ...PUBLIC_USER,
    name: 'Ada King',
  });
  vi.mocked(authService.listUsers).mockResolvedValue([PUBLIC_USER]);

  vi.mocked(sessionService.createSession).mockResolvedValue({
    token: SESSION_TOKEN,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  vi.mocked(sessionService.findSessionByToken).mockResolvedValue({
    _id: { toString: () => 'session-id' },
    userId: PUBLIC_USER.id,
    tokenHash: 'hash',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    lastUsedAt: new Date(),
  });
});

describe('GET /api/auth/csrf', () => {
  it('issues a token in a readable cookie', async () => {
    const response = await request(app).get('/api/auth/csrf');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(typeof response.body.data.csrfToken).toBe('string');

    const setCookie = (response.headers['set-cookie'] ?? []);
    const csrfCookie = setCookie.find((value) => value.startsWith(CSRF_COOKIE_NAME + '='));

    expect(csrfCookie).toBeDefined();
    expect(csrfCookie).not.toContain('HttpOnly');
  });

  it('is mounted under the API prefix', async () => {
    // Regression test: the front ends build their URLs from the shared API
    // prefix. A route that only exists without the prefix would answer 404
    // in the browser and silently break the registration.
    const prefixed = await request(app).get('/api/auth/csrf');
    const unprefixed = await request(app).get('/auth/csrf');

    expect(prefixed.status).toBe(200);
    expect(prefixed.body.data.csrfToken).toBeTruthy();
    expect(unprefixed.status).toBe(404);
  });
});

describe('POST /api/auth/register', () => {
  it('creates the account and returns the public user', async () => {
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
    expect(response.body.data.user).toEqual(PUBLIC_USER);
    expect(vi.mocked(authService.registerUser)).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct horse 1234',
    });
  });

  it('sets an HTTP-only session cookie and never returns the token', async () => {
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

    const setCookie = (response.headers['set-cookie'] ?? []);
    const sessionCookie = setCookie.find((value) => value.startsWith(SESSION_COOKIE_NAME + '='));

    expect(sessionCookie).toBeDefined();
    expect(sessionCookie).toContain('HttpOnly');
    expect(JSON.stringify(response.body)).not.toContain(SESSION_TOKEN);
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
  });

  it('rejects an invalid payload', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(vi.mocked(authService.registerUser)).not.toHaveBeenCalled();
  });

  it('refuses a registration that tries to assign a privileged role', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
        role: 'admin',
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(vi.mocked(authService.registerUser)).not.toHaveBeenCalled();
  });

  it('reports a duplicate email address with a clear error', async () => {
    vi.mocked(authService.registerUser).mockRejectedValue(
      new ApiError(
        409,
        'EMAIL_ALREADY_REGISTERED',
        'An account with that email address already exists.',
      ),
    );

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

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
  });

  it('refuses a request without a CSRF token', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse 1234',
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_TOKEN_INVALID');
    expect(vi.mocked(authService.registerUser)).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/login', () => {
  it('signs the account in and sets the session cookie', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ email: 'ada@example.com', password: 'correct horse 1234' });

    expect(response.status).toBe(200);
    expect(response.body.data.user).toEqual(PUBLIC_USER);
    expect(sessionCookieOf(response)).toContain(SESSION_COOKIE_NAME + '=');
    expect(JSON.stringify(response.body)).not.toContain(SESSION_TOKEN);
  });

  it('refuses wrong credentials with a generic message', async () => {
    vi.mocked(authService.authenticateUser).mockRejectedValue(
      new ApiError(401, 'INVALID_CREDENTIALS', 'The email address or password is incorrect.'),
    );

    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ email: 'ada@example.com', password: 'wrong horse 1234' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(sessionCookieOf(response)).toBe('');
  });

  it('rejects an invalid payload before the password is checked', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(vi.mocked(authService.authenticateUser)).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/logout', () => {
  it('invalidates the session and clears the cookie', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', csrf.cookie + '; ' + SESSION_COOKIE_NAME + '=' + SESSION_TOKEN)
      .set(CSRF_HEADER_NAME, csrf.token);

    expect(response.status).toBe(200);
    expect(response.body.data.loggedOut).toBe(true);
    expect(vi.mocked(sessionService.deleteSessionByToken)).toHaveBeenCalledWith(SESSION_TOKEN);

    const setCookie = (response.headers['set-cookie'] ?? []);
    const cleared = setCookie.find((value) => value.startsWith(SESSION_COOKIE_NAME + '='));

    expect(cleared).toContain(SESSION_COOKIE_NAME + '=;');
    expect(cleared).toContain('Expires=Thu, 01 Jan 1970');
    expect(cleared).toContain('HttpOnly');
  });

  it('answers the same way when no session exists', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token);

    expect(response.status).toBe(200);
    expect(response.body.data.loggedOut).toBe(true);
    expect(vi.mocked(sessionService.deleteSessionByToken)).not.toHaveBeenCalled();
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 without a session', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('returns the current user for a valid session', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN);

    expect(response.status).toBe(200);
    expect(response.body.data.user).toEqual(PUBLIC_USER);
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
  });

  it('returns 401 for a session that no longer exists', async () => {
    vi.mocked(sessionService.findSessionByToken).mockResolvedValue(null);

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('SESSION_EXPIRED');
  });
});

describe('GET /api/users/me', () => {
  it('returns 401 without a session', async () => {
    const response = await request(app).get('/api/users/me');

    expect(response.status).toBe(401);
  });

  it('returns the profile of the signed-in account', async () => {
    const response = await request(app)
      .get('/api/users/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN);

    expect(response.status).toBe(200);
    expect(response.body.data.user.email).toBe(PUBLIC_USER.email);
  });
});

describe('PATCH /api/users/me', () => {
  it('updates the permitted profile fields', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .patch('/api/users/me')
      .set('Cookie', csrf.cookie + '; ' + SESSION_COOKIE_NAME + '=' + SESSION_TOKEN)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ name: 'Ada King', phone: '+91 90000 00000' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.name).toBe('Ada King');
    expect(vi.mocked(authService.updateUserProfile)).toHaveBeenCalledWith(PUBLIC_USER.id, {
      name: 'Ada King',
      phone: '+91 90000 00000',
    });
  });

  it('refuses to change the role', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .patch('/api/users/me')
      .set('Cookie', csrf.cookie + '; ' + SESSION_COOKIE_NAME + '=' + SESSION_TOKEN)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ name: 'Ada King', role: 'admin' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(vi.mocked(authService.updateUserProfile)).not.toHaveBeenCalled();
  });

  it('refuses to change the password hash or the account status', async () => {
    const csrf = await issueCsrfToken();

    for (const payload of [
      { passwordHash: 'x' },
      { isActive: false },
      { id: 'someone-else' },
    ]) {
      const response = await request(app)
        .patch('/api/users/me')
        .set('Cookie', csrf.cookie + '; ' + SESSION_COOKIE_NAME + '=' + SESSION_TOKEN)
        .set(CSRF_HEADER_NAME, csrf.token)
        .send(payload);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }

    expect(vi.mocked(authService.updateUserProfile)).not.toHaveBeenCalled();
  });

  it('refuses an update without a CSRF token', async () => {
    const response = await request(app)
      .patch('/api/users/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN)
      .send({ name: 'Ada King' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_TOKEN_INVALID');
    expect(vi.mocked(authService.updateUserProfile)).not.toHaveBeenCalled();
  });
});

describe('GET /api/admin/users', () => {
  it('returns 401 without a session', async () => {
    const response = await request(app).get('/api/admin/users');

    expect(response.status).toBe(401);
  });

  it('returns 403 for a customer', async () => {
    const response = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(vi.mocked(authService.listUsers)).not.toHaveBeenCalled();
  });

  it('returns 403 for a pharmacist', async () => {
    vi.mocked(authService.findUserById).mockResolvedValue(
      fakeUserDocument({ role: 'pharmacist' }),
    );

    const response = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('returns the directory for an administrator', async () => {
    vi.mocked(authService.findUserById).mockResolvedValue(
      fakeUserDocument({ role: 'admin' }),
    );

    const response = await request(app)
      .get('/api/admin/users')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN);

    expect(response.status).toBe(200);
    expect(response.body.data.users).toHaveLength(1);
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
  });
});

describe('inactive accounts', () => {
  it('cannot use an existing session', async () => {
    vi.mocked(authService.findUserById).mockResolvedValue(
      fakeUserDocument({ isActive: false }),
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', SESSION_COOKIE_NAME + '=' + SESSION_TOKEN);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('ACCOUNT_INACTIVE');
  });
});

describe('request bodies', () => {
  it('never echo the password hash or the session token', async () => {
    const csrf = await issueCsrfToken();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Cookie', csrf.cookie)
      .set(CSRF_HEADER_NAME, csrf.token)
      .send({ email: 'ada@example.com', password: 'correct horse 1234' });

    const body = JSON.stringify(response.body);

    expect(body).not.toContain('passwordHash');
    expect(body).not.toContain('$2b$');
    expect(body).not.toContain(SESSION_TOKEN);
  });
});

