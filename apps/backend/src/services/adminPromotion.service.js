import { normalizeEmail, USER_ROLES } from '@medicare/shared';

import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { emailSchema } from '../validation/auth.js';
import { toPublicUser } from './auth.service.js';

/** Returns the first readable message of a validation error. */
function firstIssue(error) {
  return error.issues[0]?.message ?? 'The value is not valid.';
}

/**
 * Promotes one customer account to the administrator role.
 *
 * Only the role is written: the id, the name, the address, the password hash
 * and the account status of the document stay exactly as they are. The
 * account is addressed by its normalised address, so the promotion always
 * hits one single document and never another account of the pharmacy.
 *
 * The function refuses every account that is not a customer: an account that
 * is already an administrator and an account with an unexpected role are both
 * reported and left untouched.
 */
export async function promoteUserToAdmin(
  input,
) {
  if (!input.confirmed) {
    throw new ApiError(
      400,
      'ADMIN_PROMOTION_NOT_CONFIRMED',
      'The promotion was not confirmed. Set CONFIRM_ADMIN_PROMOTION=true to promote the account.',
    );
  }

  const email = emailSchema.safeParse(input.email);

  if (!email.success) {
    throw new ApiError(400, 'INVALID_PROMOTION_EMAIL', firstIssue(email.error));
  }

  // The same normalisation the API and the unique index use, so the account
  // is found under every spelling of its address.
  const normalizedEmail = normalizeEmail(email.data);

  const account = await User.findOne({ email: normalizedEmail }).exec();

  if (!account) {
    return { status: 'account_not_found', email: normalizedEmail };
  }

  if (account.role === USER_ROLES.ADMIN) {
    return { status: 'already_admin', email: account.email };
  }

  if (account.role !== USER_ROLES.CUSTOMER) {
    return { status: 'unexpected_role', email: account.email, role: account.role };
  }

  // The update is conditional on the current role, so a second promotion of
  // the same account can never change the document twice.
  const promoted = await User.findOneAndUpdate(
    { _id: account._id, role: USER_ROLES.CUSTOMER },
    { $set: { role: USER_ROLES.ADMIN } },
    { returnDocument: 'after', runValidators: true },
  ).exec();

  if (!promoted) {
    // The account changed its role between the read and the write.
    return { status: 'already_admin', email: account.email };
  }

  return { status: 'promoted', user: toPublicUser(promoted) };
}
