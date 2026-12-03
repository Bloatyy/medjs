/**
 * Authentication vocabulary shared by the API and both front ends.
 *
 * The API is the single authentication authority: the React app and the
 * Next.js app speak the same routes, use the same cookie and share these
 * constants, so neither front end can drift into its own session system.
 */

/** Roles a MediCare+ account can hold. */
export const USER_ROLES = {
  CUSTOMER: 'customer',
  PHARMACIST: 'pharmacist',
  ADMIN: 'admin',
};

/** Ordered list of every valid role value. */
export const USER_ROLE_VALUES = [
  USER_ROLES.CUSTOMER,
  USER_ROLES.PHARMACIST,
  USER_ROLES.ADMIN,
];

/** Human readable label for every role. */
export const USER_ROLE_LABELS = {
  [USER_ROLES.CUSTOMER]: 'Customer',
  [USER_ROLES.PHARMACIST]: 'Pharmacist',
  [USER_ROLES.ADMIN]: 'Administrator',
};

/** The role every self-service registration receives. */
export const DEFAULT_PUBLIC_ROLE = USER_ROLES.CUSTOMER;

/** Authentication route paths (relative to the API prefix). */
export const AUTH_ROUTES = {
  register: '/auth/register',
  login: '/auth/login',
  logout: '/auth/logout',
  me: '/auth/me',
  csrf: '/auth/csrf',
};

/** User route paths (relative to the API prefix). */
export const USER_ROUTES = {
  me: '/users/me',
};

/** Administrative route paths (relative to the API prefix). */
export const ADMIN_ROUTES = {
  users: '/admin/users',
};

/** Name of the HTTP-only cookie that carries the session token. */
export const SESSION_COOKIE_NAME = 'mc_session';

/** Name of the readable cookie that carries the CSRF token. */
export const CSRF_COOKIE_NAME = 'mc_csrf';

/** Header the CSRF token is sent back in on state-changing requests. */
export const CSRF_HEADER_NAME = 'x-csrf-token';

/**
 * Password policy enforced by the API and mirrored in both front ends.
 *
 * The maximum is expressed in bytes because bcrypt only reads the first 72
 * bytes of a password. The API rejects anything longer instead of silently
 * truncating it, so two different passwords can never share a hash.
 */
export const PASSWORD_POLICY = {
  MIN_LENGTH: 12,
  MAX_LENGTH: 72,
  MIN_LETTERS: 1,
  MIN_DIGITS: 1,
};

/** Default session lifetime in hours, used when SESSION_TTL_HOURS is unset. */
export const DEFAULT_SESSION_TTL_HOURS = 24;
