import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

import { config as loadDotenv } from 'dotenv';

import {
  PRESCRIPTION_FILE_TYPES,
  PRESCRIPTION_REVIEW_DECISIONS,
  PRESCRIPTION_STATUSES,
  USER_ROLES,
} from '@medicare/shared';

import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { parseEnv } from '../config/env.js';
import { Prescription } from '../models/Prescription.js';
import { User } from '../models/User.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

const STORAGE_ROOT = resolve(repoRoot, 'storage/prescriptions');

const BLUEPRINTS = [
  {
    status: PRESCRIPTION_STATUSES.PENDING,
    originalFileName: 'Dr Mehta - Amoxicillin Rx.pdf',
    mimeType: PRESCRIPTION_FILE_TYPES.PDF,
    extension: '.pdf',
    daysAgo: 0,
  },
  {
    status: PRESCRIPTION_STATUSES.APPROVED,
    originalFileName: 'Dr Iyer - Atorvastatin repeat.pdf',
    mimeType: PRESCRIPTION_FILE_TYPES.PDF,
    extension: '.pdf',
    daysAgo: 4,
  },
  {
    status: PRESCRIPTION_STATUSES.REJECTED,
    originalFileName: 'photo_prescription.jpg',
    mimeType: PRESCRIPTION_FILE_TYPES.JPEG,
    extension: '.jpg',
    daysAgo: 6,
    rejectionReason:
      'The image is too blurry to read the prescriber\u2019s signature and the dosage. Please upload a clearer scan.',
  },
];

/** A minimal valid single-page PDF that opens cleanly in any PDF viewer. */
const MINIMAL_PDF = Buffer.from(
  '%PDF-1.4\n' +
    '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>/Contents 4 0 R>>endobj\n' +
    '4 0 obj<</Length 55>>stream\n' +
    'BT /F1 18 Tf 72 720 Td (MediCare demo prescription) Tj ET\n' +
    'endstream endobj\n' +
    'xref\n0 5\n' +
    '0000000000 65535 f \n' +
    '0000000009 00000 n \n' +
    '0000000054 00000 n \n' +
    '0000000101 00000 n \n' +
    '0000000221 00000 n \n' +
    'trailer<</Size 5/Root 1 0 R>>\nstartxref\n331\n%%EOF',
);

/** A 1 x 1 pixel white JPEG, enough for a valid image payload. */
const MINIMAL_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////' +
    '////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAA' +
    'AAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64',
);

function bytesFor(mimeType) {
  if (mimeType === PRESCRIPTION_FILE_TYPES.PDF) return MINIMAL_PDF;
  return MINIMAL_JPEG;
}

function dateDaysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

async function writeStoredFile(fileKey, content) {
  const target = resolve(STORAGE_ROOT, fileKey);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content, { mode: 0o600 });
}

function buildFileKey(extension, when) {
  const year = String(when.getUTCFullYear());
  const month = String(when.getUTCMonth() + 1).padStart(2, '0');
  const random = randomBytes(24).toString('hex');
  return 'prescriptions/' + year + '/' + month + '/' + random + extension;
}

async function main() {
  const env = parseEnv();

  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured.');
  }

  await connectDatabase(env.DATABASE_URL);

  try {
    const customer = await User.findOne({ role: USER_ROLES.CUSTOMER, isActive: true }).sort({
      createdAt: 1,
    });
    const pharmacist = await User.findOne({ role: USER_ROLES.PHARMACIST, isActive: true }).sort({
      createdAt: 1,
    });

    if (!customer) {
      throw new Error(
        'No active customer found. Create one with: npm run user:create -- --email <addr> --role customer',
      );
    }
    if (!pharmacist) {
      throw new Error(
        'No active pharmacist found. Create one with: npm run user:create -- --email <addr> --role pharmacist',
      );
    }

    console.log('Seeding prescriptions for customer: ' + customer.email);
    console.log('  reviewer (approved/rejected) : ' + pharmacist.email);

    const existing = await Prescription.countDocuments({ userId: customer._id });
    if (existing > 0) {
      console.log('  removing ' + existing + ' existing prescriptions for this customer');
      await Prescription.deleteMany({ userId: customer._id });
    }

    let created = 0;

    for (const blueprint of BLUEPRINTS) {
      const placedAt = dateDaysAgo(blueprint.daysAgo);
      const fileKey = buildFileKey(blueprint.extension, placedAt);
      const content = bytesFor(blueprint.mimeType);

      await writeStoredFile(fileKey, content);

      const reviews =
        blueprint.status === PRESCRIPTION_STATUSES.PENDING
          ? []
          : [
              {
                // The shared constants carry the PrescriptionReviewDecision type
                // the model expects; bare string literals widen to string.
                decision:
                  blueprint.status === PRESCRIPTION_STATUSES.APPROVED
                    ? PRESCRIPTION_REVIEW_DECISIONS.APPROVE
                    : PRESCRIPTION_REVIEW_DECISIONS.REJECT,
                reviewedBy: pharmacist._id,
                reviewedByName: pharmacist.name,
                reviewedAt: new Date(placedAt.getTime() + 1000 * 60 * 90),
                rejectionReason:
                  blueprint.status === PRESCRIPTION_STATUSES.REJECTED
                    ? blueprint.rejectionReason
                    : undefined,
              },
            ];

      await Prescription.create({
        userId: customer._id,
        fileKey,
        originalFileName: blueprint.originalFileName,
        mimeType: blueprint.mimeType,
        fileSize: content.byteLength,
        status: blueprint.status,
        reviewedBy: blueprint.status === PRESCRIPTION_STATUSES.PENDING ? undefined : pharmacist._id,
        reviewedAt:
          blueprint.status === PRESCRIPTION_STATUSES.PENDING
            ? undefined
            : new Date(placedAt.getTime() + 1000 * 60 * 90),
        rejectionReason:
          blueprint.status === PRESCRIPTION_STATUSES.REJECTED
            ? blueprint.rejectionReason
            : undefined,
        reviews,
        createdAt: placedAt,
        updatedAt:
          blueprint.status === PRESCRIPTION_STATUSES.PENDING
            ? placedAt
            : new Date(placedAt.getTime() + 1000 * 60 * 90),
      });

      created += 1;
      console.log(
        '  + ' +
          blueprint.status.padEnd(10) +
          ' ' +
          blueprint.originalFileName.padEnd(40) +
          ' (' +
          blueprint.daysAgo +
          'd ago)',
      );
    }

    console.log('Done. Created ' + created + ' prescriptions.');
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('Prescription seed failed.');
  console.error(error instanceof Error ? (error.stack ?? error.message) : error);
  process.exitCode = 1;
});
