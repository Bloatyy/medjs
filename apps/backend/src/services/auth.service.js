import { randomBytes } from 'node:crypto';

import { Types } from 'mongoose';

import { DEFAULT_PUBLIC_ROLE, normalizeEmail } from '@medicare/shared';

import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from './password.service.js';

/**
 * The message every failed login returns.
 *
 * An unknown address and a wrong password produce exactly the same answer,
 * so the API never reveals which email addresses are registered.
 */
export const INVALID_CREDENTIALS_MESSAGE = 'The email address or password is incorrect.';

/**
 * Converts a stored document into the public representation.
 *
 * Only fields that are safe to publish are copied; the password hash and
 * the internal document fields never leave the service layer.
 */
export function toPublicUser(document) {
  return {
    id: document._id.toString(),
    name: document.name,
    email: document.email,
    phone: document.phone ?? null,
    role: document.role,
    isActive: document.isActive,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

/** True when the error is a MongoDB duplicate key error. */
export function isDuplicateKeyError(error) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error).code === 11000
  );
}

/**
 * Creates a customer account.
 *
 * The role is always the public default: a registration can never create an
 * administrator, whatever the client sends.
 */
export async function registerUser(input) {
  const email = normalizeEmail(input.email);
  const passwordHash = await hashPassword(input.password);

  try {
    const document = await User.create({
      name: input.name,
      email,
      passwordHash,
      ...(input.phone ? { phone: input.phone } : {}),
      role: DEFAULT_PUBLIC_ROLE,
      isActive: true,
    });

    return toPublicUser(document);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(
        409,
        'EMAIL_ALREADY_REGISTERED',
        'An account with that email address already exists.',
      );
    }

    throw error;
  }
}

/**
 * Hash of a throwaway password.
 *
 * It is used to keep the duration of a failed login constant, so a missing
 * account cannot be detected by measuring the response time.
 */
let dummyHashPromise = null;

function getDummyHash() {
  dummyHashPromise ??= hashPassword(randomBytes(32).toString('base64url'));

  return dummyHashPromise;
}

/**
 * Verifies the credentials of an account.
 *
 * An unknown address and a wrong password fail with the same generic
 * message. An inactive account is reported separately so the account owner
 * can be told what to do about it.
 */
export async function authenticateUser(email, password) {
  const document = await User.findOne({ email: normalizeEmail(email) })
    .select('+passwordHash')
    .exec();

  if (!document) {
    await verifyPassword(password, await getDummyHash());

    throw new ApiError(401, 'INVALID_CREDENTIALS', INVALID_CREDENTIALS_MESSAGE);
  }

  const isValidPassword = await verifyPassword(password, document.passwordHash);

  if (!isValidPassword) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', INVALID_CREDENTIALS_MESSAGE);
  }

  if (!document.isActive) {
    throw new ApiError(
      401,
      'ACCOUNT_INACTIVE',
      'This account is not active. Please contact MediCare+ support.',
    );
  }

  return toPublicUser(document);
}

/** Finds a user document by its id. */
export async function findUserById(id) {
  if (typeof id === 'string' && !Types.ObjectId.isValid(id)) {
    return null;
  }

  return User.findById(id).exec();
}

/**
 * Updates the profile fields a customer is allowed to change.
 *
 * Only the name and the phone number are writable. The role, the password
 * hash and the account status are never touched here.
 */
export async function updateUserProfile(
  userId,
  input,
) {
  const setFields = {};
  const unsetFields = {};

  if (input.name !== undefined) {
    setFields.name = input.name;
  }

  if (input.phone !== undefined) {
    if (input.phone === null) {
      unsetFields.phone = 1;
    } else {
      setFields.phone = input.phone;
    }
  }

  const update = {};

  if (setFields.name !== undefined) {
    update.$set = { ...update.$set, ...setFields };
  }

  if (unsetFields.phone !== undefined) {
    update.$unset = { phone: 1 };
  }

  const document = await User.findByIdAndUpdate(userId, update, {
    returnDocument: 'after',
    runValidators: true,
  }).exec();

  if (!document) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'The account could not be found.');
  }

  return toPublicUser(document);
}

/** Lists the accounts for the administrative directory. */
export async function listUsers(limit = 100) {
  const documents = await User.find().sort({ createdAt: -1 }).limit(limit).exec();

  return documents.map(toPublicUser);
}
