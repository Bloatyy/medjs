import { AUTH_ROUTES, CSRF_HEADER_NAME, USER_ROUTES } from '@medicare/shared';

import { apiRequest, ApiRequestError, PUBLIC_API_BASE_URL } from './api';

/**
 * The CSRF token of the current page.
 *
 * It is kept in memory only. Neither the session token nor the password is
 * ever written to the browser storage.
 */
let csrfToken = null;

/** The browser always talks to the API directly and sends its cookies. */
const BROWSER_OPTIONS = {
  baseUrl: PUBLIC_API_BASE_URL,
  credentials: 'include',
};

/** Requests a fresh CSRF token from the API. */
export async function fetchCsrfToken() {
  const response = await apiRequest(AUTH_ROUTES.csrf, BROWSER_OPTIONS);
  const token = response.csrfToken;

  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('The API did not return a security token.');
  }

  csrfToken = token;

  return token;
}

/** Returns the cached CSRF token and requests one when it is missing. */
export async function ensureCsrfToken() {
  return csrfToken ?? (await fetchCsrfToken());
}

/**
 * Sends a state-changing request with the CSRF token.
 *
 * A rejected token is refreshed once and the request is repeated, so an
 * expired token never surfaces as an error in the interface.
 */
async function authRequest(path, options) {
  const send = (token) =>
    apiRequest(path, {
      ...BROWSER_OPTIONS,
      method: options.method,
      ...(options.body === undefined ? {} : { body: options.body }),
      headers: { [CSRF_HEADER_NAME]: token },
    });

  try {
    return await send(await ensureCsrfToken());
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === 'CSRF_TOKEN_INVALID') {
      return await send(await fetchCsrfToken());
    }

    throw error;
  }
}

/** Creates an account and signs it in. */
export async function register(input) {
  const data = await authRequest(AUTH_ROUTES.register, {
    method: 'POST',
    body: input,
  });

  return data.user;
}

/** Signs an account in. */
export async function login(input) {
  const data = await authRequest(AUTH_ROUTES.login, {
    method: 'POST',
    body: input,
  });

  return data.user;
}

/** Signs the current account out and invalidates the session on the server. */
export async function logout() {
  await authRequest(AUTH_ROUTES.logout, { method: 'POST' });
}

/**
 * Reads the account of the current session.
 *
 * An anonymous visitor is not an error: the endpoint answers 401 and the
 * caller simply has no user.
 */
export async function getCurrentUser() {
  try {
    const data = await apiRequest(AUTH_ROUTES.me, BROWSER_OPTIONS);

    return data?.user ?? null;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

/** Updates the permitted profile fields of the current account. */
export async function updateProfile(input) {
  const data = await authRequest(USER_ROUTES.me, {
    method: 'PATCH',
    body: input,
  });

  return data.user;
}
