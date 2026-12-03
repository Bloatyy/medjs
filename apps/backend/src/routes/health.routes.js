import { Router } from 'express';
import { HEALTH_STATUS, SERVICE_NAME, SERVICE_VERSION } from '@medicare/shared';

import { getEnv } from '../config/env.js';
import { getDatabaseStatus } from '../config/database.js';

export const healthRouter = Router();

/** Liveness probe — reports that the API process is up. */
healthRouter.get('/health', (_req, res) => {
  const env = getEnv();
  const timestamp = new Date().toISOString();

  const payload = {
    status: HEALTH_STATUS.OK,
    service: SERVICE_NAME,
    version: SERVICE_VERSION,
    uptimeSeconds: Math.round(process.uptime()),
    environment: env.NODE_ENV,
    timestamp,
  };

  res.status(200).json({
    success: true,
    data: payload,
    meta: { timestamp },
  });
});

/**
 * Database probe — reports the live MongoDB connection state.
 *
 * The response never contains credentials; only the host and database name of
 * the target deployment are exposed.
 */
healthRouter.get('/health/db', (_req, res) => {
  const env = getEnv();
  const database = getDatabaseStatus(env.DATABASE_URL);
  const timestamp = new Date().toISOString();

  const payload = {
    status: database.connected ? HEALTH_STATUS.OK : HEALTH_STATUS.DEGRADED,
    database,
  };

  if (database.connected) {
    res.status(200).json({
      success: true,
      data: payload,
      meta: { timestamp },
    });
    return;
  }

  res.status(503).json({
    success: false,
    data: payload,
    error: {
      code: 'DATABASE_UNAVAILABLE',
      message: 'MongoDB is not connected. The API is running, but database features are offline.',
    },
    meta: { timestamp },
  });
});
