import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';

import { USER_ROLE_LABELS } from '@medicare/shared';

import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { parseEnv } from '../config/env.js';
import { promoteUserToAdmin } from '../services/adminPromotion.service.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

// Look for .env next to the process working directory first, then fall back
// to the repository root so a single .env file can configure the monorepo.
loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

/** The environment variable that confirms the promotion. */
const CONFIRM_ENV_VAR = 'CONFIRM_ADMIN_PROMOTION';

/** The environment variable that names the account, used when no flag is given. */
const EMAIL_ENV_VAR = 'PROMOTE_ADMIN_EMAIL';

/** Reads the address of the account from the command line. */
function readEmailArgument(argv) {
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (!argument || !argument.startsWith('--')) {
      continue;
    }

    const [name, inlineValue] = argument.slice(2).split('=');

    if (name !== 'email') {
      continue;
    }

    if (inlineValue !== undefined) {
      return inlineValue;
    }

    const next = argv[index + 1];

    return next !== undefined && !next.startsWith('--') ? next : null;
  }

  return null;
}

/**
 * Reads the explicit confirmation of the operator.
 *
 * The promotion is a deliberate act, so the script only runs when the
 * confirmation is present. The value of the variable is never printed.
 */
function isConfirmed() {
  const value = process.env[CONFIRM_ENV_VAR];

  return typeof value === 'string' && value.trim().toLowerCase() === 'true';
}

/**
 * Promotes one customer account to the administrator role.
 *
 * The script is a one-time operation that is run by hand. It is not
 * reachable through the API, it never runs on the server start and it only
 * ever writes the role of the one account it was pointed at.
 */
async function main() {
  const argv = process.argv.slice(2);
  const flags = new Set(argv);
  const env = parseEnv();

  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not configured. The script never guesses which database to write to.',
    );
  }

  if (env.NODE_ENV === 'production' && !flags.has('--allow-production')) {
    throw new Error(
      'Refusing to promote an account in a production environment. ' +
        'Pass --allow-production deliberately if that is really what you want.',
    );
  }

  const email = readEmailArgument(argv) ?? process.env[EMAIL_ENV_VAR];

  if (!email || email.trim().length === 0) {
    throw new Error(
      'Missing --email. Usage: npm run user:promote-admin -- --email <address> ' +
        'with ' +
        CONFIRM_ENV_VAR +
        '=true in the environment.',
    );
  }

  if (!isConfirmed()) {
    throw new Error(
      CONFIRM_ENV_VAR +
        ' is not set to true. The promotion is a deliberate act and has to be confirmed explicitly.',
    );
  }

  await connectDatabase(env.DATABASE_URL);

  try {
    const outcome = await promoteUserToAdmin({ email, confirmed: true });

    if (outcome.status === 'promoted') {
      console.log('MediCare+ account promoted.');
      console.log('  email : ' + outcome.user.email);
      console.log('  name  : ' + outcome.user.name);
      console.log('  role  : ' + USER_ROLE_LABELS[outcome.user.role]);
      console.log(
        'Only the role was changed. The id, the name, the address and the password of the account are untouched.',
      );
      return;
    }

    if (outcome.status === 'account_not_found') {
      console.error('No account was found for ' + outcome.email + '. Nothing was changed.');
      process.exitCode = 1;
      return;
    }

    if (outcome.status === 'already_admin') {
      console.error(
        'The account ' + outcome.email + ' is already an administrator. Nothing was changed.',
      );
      process.exitCode = 1;
      return;
    }

    console.error(
      'The account ' +
        outcome.email +
        ' has the role ' +
        USER_ROLE_LABELS[outcome.role] +
        '. Only a customer account can be promoted. Nothing was changed.',
    );
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('The promotion failed.');
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
