

import { isDatabaseConnected } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

/** Fails fast with a clear error when MongoDB is not connected. */
export const requireDatabaseConnection = (_req, _res, next) => {
  if (!isDatabaseConnected()) {
    next(
      new ApiError(
        503,
        'DATABASE_UNAVAILABLE',
        'The service is unavailable because MongoDB is not connected.',
      ),
    );
    return;
  }

  next();
};
