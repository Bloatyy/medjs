import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';

import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnv } from './config/env.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');

// Look for .env next to the process working directory first, then fall back
// to the repository root so a single .env file can configure the whole
// monorepo.
loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

async function start() {
  const env = getEnv();
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(`MediCare+ API listening on http://localhost:${env.PORT} [${env.NODE_ENV}]`);
  });

  if (env.DATABASE_URL) {
    try {
      await connectDatabase(env.DATABASE_URL);
      console.log('MongoDB connected.');
    } catch (error) {
      console.error(
        'MongoDB connection failed — the API will keep running and /api/health/db will report the database as disconnected.',
        error,
      );
    }
  } else {
    console.warn(
      'DATABASE_URL is not configured — /api/health/db will report the database as disconnected.',
    );
  }

  const shutdown = (signal) => {
    console.log(`${signal} received — shutting down.`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('Failed to start the MediCare+ API.', error);
  process.exit(1);
});
