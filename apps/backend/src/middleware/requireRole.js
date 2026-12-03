

import { ApiError } from '../utils/ApiError.js';

/**
 * Restricts a route to the given roles.
 *
 * The role always comes from the session on the server, never from a value
 * the browser supplied.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    const auth = req.auth;

    if (!auth) {
      next(new ApiError(401, 'AUTH_REQUIRED', 'You must be signed in to continue.'));
      return;
    }

    if (!allowedRoles.includes(auth.user.role)) {
      next(
        new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'),
      );
      return;
    }

    next();
  };
}
