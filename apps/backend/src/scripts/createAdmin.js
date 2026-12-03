import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';

import { USER_ROLE_LABELS } from '@medicare/shared';

import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { parseEnv } from '../config/env.js';
import { bootstrapAdmin } from '../services/adminBootstrap.service.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

// Look for .env next to the process working directory first, then fall back
// to the repository root so a single .env file can configure the monorepo.
loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

/** The environment variables the script reads. */
const NAME_ENV_VAR = 'ADMIN_NAME';
const EMAIL_ENV_VAR = 'ADMIN_EMAIL';
const PASSWORD_ENV_VAR = 'ADMIN_PASSWORD';

/**
 * Reads a required environment variable.
 *
 * Only the name of the variable is reported, never its value, so a missing
 * configuration can be fixed without leaking a secret into the terminal.
 */
function readRequiredEnv(name) {
  const value = process.env[name];

  if (!value || value.trim().length === 0) {
    throw new Error(
      name +
        ' is not set. The bootstrap reads the administrator from the environment, ' +
        'so the credentials never appear in the shell history or in the process list.',
    );
  }

  return value.trim();
}

/**
 * Creates the first administrator of the installation.
 *
 * The script is the only supported way to create an administrator. It runs
 * by hand, it is never exposed through the API and it is never called when
 * the server starts.
 */
async function main() {
  const flags = new Set(process.argv.slice(2));
  const env = parseEnv();

  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not configured. The script never guesses which database to write to.',
    );
  }

  if (env.NODE_ENV === 'production' && !flags.has('--allow-production')) {
    throw new Error(
      'Refusing to create an administrator in a production environment. ' +
        'Pass --allow-production deliberately if that is really what you want.',
    );
  }

  const name = readRequiredEnv(NAME_ENV_VAR);
  const email = readRequiredEnv(EMAIL_ENV_VAR);
  const password = readRequiredEnv(PASSWORD_ENV_VAR);

  await connectDatabase(env.DATABASE_URL);

  try {
    const outcome = await bootstrapAdmin({ name, email, password });

    if (outcome.status === 'created') {
      console.log('MediCare+ administrator created.');
      console.log('  email : ' + outcome.admin.email);
      console.log('  name  : ' + outcome.admin.name);
      console.log('  role  : ' + USER_ROLE_LABELS[outcome.admin.role]);
      console.log('  the password was read from ' + PASSWORD_ENV_VAR + ' and is never printed.');
      console.log('Sign in with the same address and password on the storefront.');
      return;
    }

    if (outcome.status === 'admin_already_exists') {
      console.error(
        'An administrator already exists (' +
          outcome.email +
          '). Nothing was created and no account was changed.',
      );
      console.error(
        'Use the account script to add another administrator: ' +
          'npm run user:create --workspace @medicare/backend -- --email <address> --role admin',
      );
      process.exitCode = 1;
      return;
    }

    console.error(
      'An account with the address ' +
        outcome.email +
        ' already exists (role: ' +
        USER_ROLE_LABELS[outcome.role] +
        '). Nothing was created and the existing account was not changed.',
    );
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('The administrator bootstrap failed.');
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
