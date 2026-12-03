import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';

import {
  checkPasswordStrength,
  DEFAULT_PUBLIC_ROLE,
  normalizeEmail,
  USER_ROLE_LABELS,
  USER_ROLE_VALUES,
} from '@medicare/shared';

import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { parseEnv } from '../config/env.js';
import { User } from '../models/User.js';
import { hashPassword } from '../services/password.service.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

/** Environment variable the password is read from. */
const PASSWORD_ENV_VAR = 'MEDICARE_USER_PASSWORD';

/** Reads the command line flags of the script. */
function parseArgs(argv) {
  const flags = new Set();
  const values = new Map();

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (!argument || !argument.startsWith('--')) {
      continue;
    }

    const [name, inlineValue] = argument.slice(2).split('=');

    if (!name) {
      continue;
    }

    if (inlineValue !== undefined) {
      values.set(name, inlineValue);
      continue;
    }

    const next = argv[index + 1];

    if (next === undefined || next.startsWith('--')) {
      flags.add(name);
      continue;
    }

    values.set(name, next);
    index += 1;
  }

  const email = values.get('email');
  const role = values.get('role') ?? DEFAULT_PUBLIC_ROLE;

  if (!email) {
    throw new Error(
      'Missing --email. Usage: npm run user:create -- --email <address> [--role customer|pharmacist|admin] [--name "<name>"]',
    );
  }

  if (!USER_ROLE_VALUES.includes(role)) {
    throw new Error(
      'Unknown --role "' +
        role +
        '". Valid roles: ' +
        USER_ROLE_VALUES.join(', ') +
        '.',
    );
  }

  return {
    email: normalizeEmail(email),
    name: values.get('name') ?? email.split('@')[0] ?? 'MediCare+ user',
    role: role,
    allowProduction: flags.has('allow-production'),
  };
}

/**
 * Creates or updates an account.
 *
 * The script is the only supported way to create a pharmacist or an
 * administrator: it never runs against a production database by accident
 * and it never accepts a password on the command line.
 */
async function main() {
  const options = parseArgs(process.argv.slice(2));
  const env = parseEnv();

  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not configured. The script never guesses which database to write to.',
    );
  }

  if (env.NODE_ENV === 'production' && !options.allowProduction) {
    throw new Error(
      'Refusing to create an account in production. Pass --allow-production deliberately if that is really what you want.',
    );
  }

  const password = process.env[PASSWORD_ENV_VAR];

  if (!password) {
    throw new Error(
      PASSWORD_ENV_VAR +
        ' is not set. The password is read from the environment so it never appears in the shell history or in the process list.',
    );
  }

  const strength = checkPasswordStrength(password);

  if (!strength.valid) {
    throw new Error('The password does not satisfy the password policy: ' + strength.issues.join(' '));
  }

  const passwordHash = await hashPassword(password);

  await connectDatabase(env.DATABASE_URL);

  try {
    const existing = await User.findOne({ email: options.email }).exec();

    if (existing) {
      existing.name = options.name;
      existing.passwordHash = passwordHash;
      existing.role = options.role;
      existing.isActive = true;

      await existing.save();

      console.log('Updated the existing account.');
    } else {
      await User.create({
        name: options.name,
        email: options.email,
        passwordHash,
        role: options.role,
        isActive: true,
      });

      console.log('Created a new account.');
    }

    console.log('MediCare+ account setup');
    console.log('  email : ' + options.email);
    console.log('  name  : ' + options.name);
    console.log('  role  : ' + USER_ROLE_LABELS[options.role]);
    console.log('  the password was read from ' + PASSWORD_ENV_VAR + ' and is never printed.');
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('The account script failed.');
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
