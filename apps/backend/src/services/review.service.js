import { Types } from 'mongoose';

import { REVIEW_LIMITS } from '@medicare/shared';

import { Review } from '../models/Review.js';

/**
 * The public name of a reviewer: the first name and the initial of the last
 * name ("Priya Sharma" -> "Priya S."). The full name stays on the account.
 */
export function toReviewerName(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? 'Customer';
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined;

  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : first;
}

function toCustomerReview(document) {
  return {
    id: document._id.toString(),
    authorName: document.authorName,
    rating: document.rating,
    comment: document.comment,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

/** The newest customer reviews, for the public home page. */
export async function listReviews(
  limit = REVIEW_LIMITS.LIST_LIMIT,
) {
  const documents = await Review.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return documents.map(toCustomerReview);
}

/**
 * Saves the review of the signed-in customer.
 *
 * A customer has one review: writing again replaces the rating and the text
 * of the earlier one. The author comes from the session, never the body.
 */
export async function saveReview(
  user,
  input,
) {
  const document = await Review.findOneAndUpdate(
    { userId: new Types.ObjectId(user.id) },
    {
      $set: {
        authorName: toReviewerName(user.name),
        rating: input.rating,
        comment: input.comment,
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  ).lean();

  if (!document) {
    throw new Error('The review could not be saved.');
  }

  return toCustomerReview(document);
}
