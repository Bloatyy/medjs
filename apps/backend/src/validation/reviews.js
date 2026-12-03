import { z } from 'zod';

import { REVIEW_LIMITS } from '@medicare/shared';

/**
 * The body of POST /api/reviews.
 *
 * The schema is strict: the author, the date and the account are taken from
 * the session by the API, so a body that tries to set them is rejected.
 */
export const createReviewSchema = z
  .object({
    rating: z
      .number({ error: 'The rating is required' })
      .int('The rating must be a whole number')
      .min(REVIEW_LIMITS.MIN_RATING, 'The rating must be at least ' + REVIEW_LIMITS.MIN_RATING)
      .max(REVIEW_LIMITS.MAX_RATING, 'The rating must be at most ' + REVIEW_LIMITS.MAX_RATING),
    comment: z
      .string({ error: 'The review text is required' })
      .trim()
      .min(
        REVIEW_LIMITS.MIN_COMMENT_LENGTH,
        'The review must be at least ' + REVIEW_LIMITS.MIN_COMMENT_LENGTH + ' characters long',
      )
      .max(
        REVIEW_LIMITS.MAX_COMMENT_LENGTH,
        'The review must be at most ' + REVIEW_LIMITS.MAX_COMMENT_LENGTH + ' characters long',
      ),
  })
  .strict();

/** Validates the body of POST /api/reviews. */
export function parseCreateReviewPayload(payload) {
  const result = createReviewSchema.safeParse(payload);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}
