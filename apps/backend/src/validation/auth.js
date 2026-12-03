import { z } from 'zod';

import { PASSWORD_POLICY, utf8ByteLength } from '@medicare/shared';

const EMAIL_MAX_LENGTH = 254;
const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 80;
const PHONE_MIN_LENGTH = 6;
const PHONE_MAX_LENGTH = 20;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{5,18}$/;

export const nameSchema = z
  .string({ error: 'The name is required' })
  .trim()
  .min(NAME_MIN_LENGTH, 'The name must be at least ' + NAME_MIN_LENGTH + ' characters long')
  .max(NAME_MAX_LENGTH, 'The name must be at most ' + NAME_MAX_LENGTH + ' characters long');

export const emailSchema = z
  .email('The email address is not valid')
  .max(EMAIL_MAX_LENGTH, 'The email address is too long');

const phoneSchema = z
  .string()
  .trim()
  .min(
    PHONE_MIN_LENGTH,
    'The phone number must be at least ' + PHONE_MIN_LENGTH + ' characters long',
  )
  .max(
    PHONE_MAX_LENGTH,
    'The phone number must be at most ' + PHONE_MAX_LENGTH + ' characters long',
  )
  .regex(PHONE_PATTERN, 'The phone number may only contain digits, spaces, dashes and a leading +');

const passwordSchema = z
  .string({ error: 'The password is required' })
  .min(
    PASSWORD_POLICY.MIN_LENGTH,
    'The password must be at least ' + PASSWORD_POLICY.MIN_LENGTH + ' characters long',
  )
  .refine(
    (value) => utf8ByteLength(value) <= PASSWORD_POLICY.MAX_LENGTH,
    'The password must be at most ' + PASSWORD_POLICY.MAX_LENGTH + ' bytes long',
  )
  .refine((value) => /[A-Za-z]/.test(value), 'The password must contain at least one letter')
  .refine((value) => /[0-9]/.test(value), 'The password must contain at least one number');

/**
 * Registration payload.
 *
 * The schema is strict: an unknown key — a role, a password hash, an
 * account flag — is rejected instead of being ignored, so a client can never
 * smuggle privileged fields into an account.
 */
export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    phone: phoneSchema.optional(),
  })
  .strict();

/**
 * Login payload.
 *
 * The password is only checked for presence here: the strength policy
 * applies to new passwords, and a failed login must always end in the same
 * generic answer.
 */
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string({ error: 'The password is required' })
      .min(1, 'The password is required')
      .max(200, 'The password is too long'),
  })
  .strict();

/**
 * Profile update payload.
 *
 * Only the name and the phone number may be changed. Every other key is
 * rejected, so a profile update can never change the role, the password
 * hash or the account status.
 */
export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    phone: phoneSchema.nullable().optional(),
  })
  .strict()
  .refine(
    (value) => value.name !== undefined || value.phone !== undefined,
    'Provide at least one field to update',
  );

/** Validates the registration payload of a request. */
export function parseRegisterPayload(payload) {
  const result = registerSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}

/** Validates the login payload of a request. */
export function parseLoginPayload(payload) {
  const result = loginSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}

/** Validates the profile update payload of a request. */
export function parseProfileUpdatePayload(payload) {
  const result = updateProfileSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}
