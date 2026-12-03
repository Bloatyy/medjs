import mongoose, { Schema, model } from 'mongoose';

const authSessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'The session must belong to a user'],
      index: true,
    },
    tokenHash: {
      type: String,
      required: [true, 'The session token hash is required'],
    },
    expiresAt: {
      type: Date,
      required: [true, 'The session expiry is required'],
    },
    lastUsedAt: {
      type: Date,
      required: [true, 'The last usage timestamp is required'],
      default: () => new Date(),
    },
    userAgent: {
      type: String,
      maxlength: [300, 'The user agent must be at most 300 characters long'],
    },
    ip: {
      type: String,
      maxlength: [64, 'The IP address must be at most 64 characters long'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'auth_sessions',
  },
);

/** A token hash identifies exactly one session. */
authSessionSchema.index({ tokenHash: 1 }, { unique: true, name: 'auth_session_token_unique' });

/**
 * TTL index — the session-cleanup strategy.
 *
 * MongoDB removes the document on its own as soon as it expires, so expired
 * sessions never pile up and no background job is required.
 */
authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'auth_session_ttl' });

/** The registered model. */
export const AuthSession =
  (mongoose.models.AuthSession) ??
  model('AuthSession', authSessionSchema);
