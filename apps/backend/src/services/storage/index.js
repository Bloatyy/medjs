import { getEnv } from '../../config/env.js';
import { LocalPrescriptionStorage } from './local.storage.js';
import { S3PrescriptionStorage } from './s3.storage.js';

let cachedAdapter = null;

/**
 * Returns the configured prescription storage.
 *
 * The adapter is created once per process: the local driver keeps an open
 * handle on its directory and the S3 driver keeps a connection pool.
 */
export function getPrescriptionStorage() {
  if (cachedAdapter) {
    return cachedAdapter;
  }

  const env = getEnv();

  if (env.PRESCRIPTION_STORAGE_DRIVER === 's3') {
    if (!env.S3_BUCKET) {
      throw new Error('S3_BUCKET is required when PRESCRIPTION_STORAGE_DRIVER is s3.');
    }

    cachedAdapter = new S3PrescriptionStorage({
      bucket: env.S3_BUCKET,
      region: env.S3_REGION,
      ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
      ...(env.S3_ACCESS_KEY_ID ? { accessKeyId: env.S3_ACCESS_KEY_ID } : {}),
      ...(env.S3_SECRET_ACCESS_KEY ? { secretAccessKey: env.S3_SECRET_ACCESS_KEY } : {}),
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
    });

    return cachedAdapter;
  }

  cachedAdapter = new LocalPrescriptionStorage(env.PRESCRIPTION_STORAGE_DIR);

  return cachedAdapter;
}

/** Drops the cached adapter (used by the tests). */
export function resetPrescriptionStorage() {
  cachedAdapter = null;
}
