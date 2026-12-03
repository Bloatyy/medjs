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

// Look for .env next to the process working directory first, then fall back
// to the repository root so a single .env file can configure the monorepo.
loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

/**
 * Seeds the development catalogue.
 *
 * The script upserts on the stable slug of every entry, so it can be run as
 * often as needed and never deletes or overwrites unrelated documents.
 */
async function main() {
  const flags = new Set(process.argv.slice(2));
  const dryRun = flags.has('--dry-run');
  const env = parseEnv();

  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not configured. The seed script never guesses which database to write to.',
    );
  }

  if (env.NODE_ENV === 'production' && !flags.has('--allow-production')) {
    throw new Error(
      'Refusing to seed a production database. Use NODE_ENV=development, or pass --allow-production deliberately.',
    );
  }

  const target = describeDatabaseTarget(env.DATABASE_URL);
  const targetName = target.name ? target.name : 'unknown';
  const targetHost = target.host ? target.host : 'unknown';

  console.log('MediCare+ catalogue seed');
  console.log('  target database : ' + targetName + ' at ' + targetHost);
  console.log('  entries         : ' + SEED_MEDICINES.length);
  console.log('  mode            : ' + (dryRun ? 'dry run (no writes)' : 'upsert'));

  if (dryRun) {
    for (const medicine of SEED_MEDICINES) {
      console.log('  - ' + medicine.slug);
    }
    console.log('Dry run finished. Nothing was written.');
    return;
  }

  await connectDatabase(env.DATABASE_URL);

  try {
    const operations = SEED_MEDICINES.map((medicine) => ({
      updateOne: {
        filter: { slug: medicine.slug },
        // A medicine without a fitting product photo has its old photo
        // removed, so a stale or wrong image never survives a re-seed.
        update: medicine.imageUrl
          ? { $set: { ...medicine, isDemo: true } }
          : { $set: { ...medicine, isDemo: true }, $unset: { imageUrl: 1 } },
        upsert: true,
      },
    }));

    const result = await Medicine.bulkWrite(operations, { ordered: false });

    // Remove orphan demo entries: previously-seeded (isDemo:true) documents
    // whose slug is no longer in the current seed list. Non-demo documents
    // created manually through the admin UI are never touched.
    const activeSlugs = SEED_MEDICINES.map((medicine) => medicine.slug);
    const purge = await Medicine.deleteMany({
      isDemo: true,
      slug: { $nin: activeSlugs },
    });

    console.log('Seed finished.');
    console.log('  created : ' + result.upsertedCount);
    console.log('  updated : ' + result.modifiedCount);
    console.log('  matched : ' + result.matchedCount);
    console.log('  purged  : ' + purge.deletedCount + ' (orphaned demo entries)');
    console.log(
      'Existing documents were updated in place by slug. Only orphaned demo entries were removed; manually added catalogue items were preserved.',
    );
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('The seed script failed.');
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
