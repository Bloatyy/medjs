import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { API_PREFIX } from '@medicare/shared';

import { getEnv, parseCorsOrigins } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiRouter } from './routes/index.js';

/**
 * Creates the Express application.
 *
 * Application setup is deliberately separated from the server bootstrap
 * (see server.js) so the app can be created inside tests without binding a
 * port.
 */
export function createApp() {
  const env = getEnv();
  const app = express();

  app.disable('x-powered-by');

  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: buildCorsOriginHandler(parseCorsOrigins(env.CORS_ORIGINS)),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.NODE_ENV !== 'test') {
    app.use(requestLogger());
  }

  app.use(API_PREFIX, apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

/**
 * Builds the CORS origin delegate. Requests without an origin (server to
 * server calls, curl) are allowed; browsers are limited to the configured
 * origins.
 */
function buildCorsOriginHandler(allowedOrigins) {
  return (
    origin,
    callback,
  ) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    // No CORS headers are sent for unknown origins — the browser blocks the
    // response instead of the API failing the request.
    callback(null, false);
  };
}
