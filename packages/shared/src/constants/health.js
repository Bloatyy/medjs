/** Health status vocabulary used by the API health endpoints. */
export const HEALTH_STATUS = {
  OK: 'ok',
  DEGRADED: 'degraded',
  DOWN: 'down',
};

/** Service identity reported by `GET /api/health`. */
export const SERVICE_NAME = 'medicare-backend';
export const SERVICE_VERSION = '0.1.0';

/** Health route paths (relative to the API prefix). */
export const HEALTH_ROUTES = {
  base: '/health',
  database: '/health/db',
};
