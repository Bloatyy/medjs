import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';

import { describeDatabaseTarget } from '@medicare/shared';

import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { parseEnv } from '../config/env.js';
import { Medicine } from '../models/Medicine.js';
import { SEED_MEDICINES } from './seedData.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

/**
 * Refreshes only the product photos of the demo catalogue.
 *
 * Unlike `npm run seed`, which rewrites every field of a demo medicine (and so
 * resets stock and prices changed in the admin dashboard), this script touches
 * nothing but `imageUrl`, and only on demo documents matched by slug.
 *
 * Usage: npm run seed:images [-- --dry-run]
 */
async function main() {
  const flags = new Set(process.argv.slice(2));
  const dryRun = flags.has('--dry-run');
  const env = parseEnv();

  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured.');
  }

  if (env.NODE_ENV === 'production' && !flags.has('--allow-production')) {
    throw new Error('Refusing to write to a production database without --allow-production.');
  }

  const target = describeDatabaseTarget(env.DATABASE_URL);
  const withPhoto = SEED_MEDICINES.filter((medicine) => medicine.imageUrl).length;

  console.log('MediCare+ product photo refresh');
  console.log(
    '  target database : ' + (target.name ?? 'unknown') + ' at ' + (target.host ?? 'unknown'),
  );
  console.log('  with a photo    : ' + withPhoto + ' of ' + SEED_MEDICINES.length);

  if (dryRun) {
    console.log('Dry run finished. Nothing was written.');
    return;
  }

  await connectDatabase(env.DATABASE_URL);

  try {
    const result = await Medicine.bulkWrite(
      SEED_MEDICINES.map((medicine) => ({
        updateOne: {
          filter: { slug: medicine.slug, isDemo: true },
          update: medicine.imageUrl
            ? { $set: { imageUrl: medicine.imageUrl } }
            : { $unset: { imageUrl: 1 } },
        },
      })),
      { ordered: false },
    );

    console.log('  matched : ' + result.matchedCount);
    console.log('  changed : ' + result.modifiedCount);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
