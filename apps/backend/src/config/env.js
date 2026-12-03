import { z } from 'zod';

import { DEFAULT_CORS_ORIGINS, DEFAULT_SESSION_TTL_HOURS } from '@medicare/shared';
import { PRESCRIPTION_MAX_FILE_SIZE_BYTES, PRESCRIPTION_SIGNED_URL_TTL_SECONDS } from '@medicare/shared';

import { DEFAULT_PRESCRIPTION_STORAGE_DIR } from './paths.js';

/**
 * Minimum length of the externally supplied session secret.
 *
 * The secret signs the CSRF tokens, so a short one would weaken the CSRF
 * protection of every state-changing request.
 */
export const SESSION_SECRET_MIN_LENGTH = 32;

/**
 * Environment schema for the MediCare+ API.
 *
 * DATABASE_URL is optional so the API (and its health endpoints) can boot
 * without a database — it is validated whenever it is provided.
 */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().max(65535).default(4000),
    DATABASE_URL: z
      .string()
      .min(1, 'DATABASE_URL cannot be empty')
      .refine(
        (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
        'DATABASE_URL must be a MongoDB connection string (mongodb:// or mongodb+srv://)',
      )
      .optional(),
    /**
     * Comma separated list of the browser origins the API answers.
     *
     * The default covers every local front end, including the preview server
     * that serves the production build of the React storefront.
     */
    CORS_ORIGINS: z.string().default(DEFAULT_CORS_ORIGINS),
    /**
     * Secret used to sign the CSRF tokens.
     *
     * It is required in production and optional elsewhere, where a random
     * per-process secret is used instead. No secret is ever committed to the
     * repository.
     */
    SESSION_SECRET: z
      // An empty value in the .env file means "not configured", exactly like
      // a missing variable.
      .preprocess(
        (value) => (typeof value === 'string' && value.trim().length === 0 ? undefined : value),
        z
          .string()
          .min(
            SESSION_SECRET_MIN_LENGTH,
            'SESSION_SECRET must be at least ' + SESSION_SECRET_MIN_LENGTH + ' characters long',
          )
          .optional(),
      ),
    /** Lifetime of a session in hours — the cookie and the stored session share it. */
    SESSION_TTL_HOURS: z.coerce
      .number()
      .int('SESSION_TTL_HOURS must be a whole number of hours')
      .min(1, 'SESSION_TTL_HOURS must be 1 or greater')
      .max(24 * 30, 'SESSION_TTL_HOURS must be 720 or lower')
      .default(DEFAULT_SESSION_TTL_HOURS),
    /**
     * Cookie security flag.
     *
     * `auto` marks the cookies Secure in production and leaves them
     * usable over plain HTTP in development.
     */
    COOKIE_SECURE: z.enum(['auto', 'true', 'false']).default('auto'),
    /** SameSite policy of the session and CSRF cookies. */
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    /**
     * Optional domain of the session cookie.
     *
     * It is only needed when the API and the front ends live on different
     * hosts of the same domain and the server side of a front end has to
     * read the session cookie.
     */
    COOKIE_DOMAIN: z
      .string()
      .min(1, 'COOKIE_DOMAIN cannot be empty')
      .regex(/^[A-Za-z0-9.-]+$/, 'COOKIE_DOMAIN must be a plain domain name')
      .optional(),
    /**
     * Storage driver of the prescription documents.
     *
     * "local" keeps the files in a private directory on the API host, which
     * is the right choice for development and for a single-node deployment.
     * "s3" reads and writes the documents in a private object storage
     * bucket, which is the right choice for a scaled deployment.
     */
    PRESCRIPTION_STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    /**
     * Directory of the local prescription storage.
     *
     * The directory is never served by the API as a static folder; the files
     * are only reachable through the authenticated download route.
     */
    PRESCRIPTION_STORAGE_DIR: z
      .string()
      .min(1, 'PRESCRIPTION_STORAGE_DIR cannot be empty')
      .default(DEFAULT_PRESCRIPTION_STORAGE_DIR),
    /**
     * Maximum size of an uploaded prescription in bytes.
     */
    PRESCRIPTION_MAX_FILE_SIZE_BYTES: z.coerce
      .number()
      .int('PRESCRIPTION_MAX_FILE_SIZE_BYTES must be a whole number of bytes')
      .min(1, 'PRESCRIPTION_MAX_FILE_SIZE_BYTES must be 1 or greater')
      .max(50 * 1024 * 1024, 'PRESCRIPTION_MAX_FILE_SIZE_BYTES must be 50 MB or lower')
      .default(PRESCRIPTION_MAX_FILE_SIZE_BYTES),
    /**
     * Lifetime of a signed object-storage URL in seconds.
     */
    PRESCRIPTION_SIGNED_URL_TTL_SECONDS: z.coerce
      .number()
      .int('PRESCRIPTION_SIGNED_URL_TTL_SECONDS must be a whole number of seconds')
      .min(10, 'PRESCRIPTION_SIGNED_URL_TTL_SECONDS must be 10 or greater')
      .max(3600, 'PRESCRIPTION_SIGNED_URL_TTL_SECONDS must be 3600 or lower')
      .default(PRESCRIPTION_SIGNED_URL_TTL_SECONDS),
    /**
     * Bucket of the private object storage. Required for the s3 driver.
     */
    S3_BUCKET: z.string().min(1, 'S3_BUCKET cannot be empty').optional(),
    /** Region of the object storage. */
    S3_REGION: z.string().min(1, 'S3_REGION cannot be empty').default('us-east-1'),
    /** Custom endpoint, for example a MinIO or LocalStack gateway. */
    S3_ENDPOINT: z.string().min(1, 'S3_ENDPOINT cannot be empty').optional(),
    /** Access key of the object storage. */
    S3_ACCESS_KEY_ID: z.string().min(1, 'S3_ACCESS_KEY_ID cannot be empty').optional(),
    /** Secret key of the object storage. */
    S3_SECRET_ACCESS_KEY: z.string().min(1, 'S3_SECRET_ACCESS_KEY cannot be empty').optional(),
    /** Whether the SDK addresses the bucket with path style URLs. */
    S3_FORCE_PATH_STYLE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    /** Razorpay Key ID (use rzp_test_... for test mode). */
    RAZORPAY_KEY_ID: z.preprocess(
      (value) => (typeof value === 'string' && value.trim().length === 0 ? undefined : value),
      z.string().trim().min(1, 'RAZORPAY_KEY_ID cannot be empty').optional(),
    ),
    /** Razorpay Key Secret paired with RAZORPAY_KEY_ID. */
    RAZORPAY_KEY_SECRET: z.preprocess(
      (value) => (typeof value === 'string' && value.trim().length === 0 ? undefined : value),
      z.string().trim().min(1, 'RAZORPAY_KEY_SECRET cannot be empty').optional(),
    ),
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV === 'production' && !value.SESSION_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_SECRET'],
        message: 'SESSION_SECRET is required in production',
      });
    }

    if (value.COOKIE_SAMESITE === 'none' && value.COOKIE_SECURE !== 'true') {
      ctx.addIssue({
        code: 'custom',
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true when COOKIE_SAMESITE is none',
      });
    }

    if (value.PRESCRIPTION_STORAGE_DRIVER === 's3' && !value.S3_BUCKET) {
      ctx.addIssue({
        code: 'custom',
        path: ['S3_BUCKET'],
        message: 'S3_BUCKET is required when PRESCRIPTION_STORAGE_DRIVER is s3',
      });
    }

    if (
      value.PRESCRIPTION_STORAGE_DRIVER === 's3' &&
      Boolean(value.S3_ACCESS_KEY_ID) !== Boolean(value.S3_SECRET_ACCESS_KEY)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['S3_SECRET_ACCESS_KEY'],
        message:
          'S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY have to be configured together',
      });
    }

    if (Boolean(value.RAZORPAY_KEY_ID) !== Boolean(value.RAZORPAY_KEY_SECRET)) {
      ctx.addIssue({
        code: 'custom',
        path: ['RAZORPAY_KEY_SECRET'],
        message: 'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET have to be configured together',
      });
    }

    if (
      value.NODE_ENV !== 'production' &&
      value.RAZORPAY_KEY_ID &&
      !value.RAZORPAY_KEY_ID.startsWith('rzp_test_')
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['RAZORPAY_KEY_ID'],
        message: 'RAZORPAY_KEY_ID must be a test key (rzp_test_...) outside production',
      });
    }
  });

let cachedEnv = null;

/** Parses and validates an environment source, throwing a readable error. */
export function parseEnv(source = process.env) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
      .join('; ');

    throw new Error(`Invalid environment configuration — ${details}`);
  }

  return result.data;
}

/** Returns the validated environment, parsing it once and caching the result. */
export function getEnv() {
  cachedEnv ??= parseEnv();
  return cachedEnv;
}

/** Clears the cached environment (used by tests). */
export function resetEnvCache() {
  cachedEnv = null;
}

/**
 * Splits the comma separated CORS_ORIGINS value into a list of origins.
 * Trailing slashes are stripped because a browser's Origin header never has
 * one, and the origin check is an exact match: a URL pasted from the address
 * bar would otherwise silently block every request from that front end.
 */
export function parseCorsOrigins(value) {
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}
