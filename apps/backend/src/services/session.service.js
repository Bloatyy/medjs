import { createHash, randomBytes } from 'node:crypto';

import { Types } from 'mongoose';

import { getEnv } from '../config/env.js';
import { AuthSession } from '../models/AuthSession.js';

/** Hashes a session token for storage. */
export function hashSessionToken(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/** Converts an id into an ObjectId. */
function toObjectId(userId) {
  if (userId instanceof Types.ObjectId) {
    return userId;
  }

  if (!Types.ObjectId.isValid(userId)) {
    throw new Error('The user id is not a valid MongoDB ObjectId.');
  }

  return new Types.ObjectId(userId);
}

/**
 * Creates a session and returns the raw token.
 *
 * The token is generated with the cryptographic random number generator and
 * only its SHA-256 hash is written to the database.
 */
export async function createSession(
  userId,
  context = {},
) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + getEnv().SESSION_TTL_HOURS * 60 * 60 * 1000);

  await AuthSession.create({
    userId: toObjectId(userId),
    tokenHash: hashSessionToken(token),
    expiresAt,
    lastUsedAt: new Date(),
    ...(context.userAgent ? { userAgent: context.userAgent.slice(0, 300) } : {}),
    ...(context.ip ? { ip: context.ip.slice(0, 64) } : {}),
  });

  return { token, expiresAt };
}

/**
 * Finds a live session for a raw token.
 *
 * An expired session is removed on the spot; the TTL index removes the rest
 * in the background.
 */
export async function findSessionByToken(token) {
  const session = await AuthSession.findOne({ tokenHash: hashSessionToken(token) }).exec();

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await AuthSession.deleteOne({ _id: session._id }).exec();
    return null;
  }

  return session;
}

/** Invalidates a single session on the server. */
export async function deleteSessionByToken(token) {
  await AuthSession.deleteOne({ tokenHash: hashSessionToken(token) }).exec();
}

/** Invalidates every session of a user, for example when an account is closed. */
export async function deleteSessionsForUser(userId) {
  await AuthSession.deleteMany({ userId: toObjectId(userId) }).exec();
}
