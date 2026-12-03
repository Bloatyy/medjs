import { z } from 'zod';

import {
  PRESCRIPTION_PAGINATION,
  PRESCRIPTION_REJECTION_REASON_MAX_LENGTH,
  PRESCRIPTION_REJECTION_REASON_MIN_LENGTH,
  PRESCRIPTION_REVIEW_DECISION_VALUES,
  PRESCRIPTION_STATUS_VALUES,
} from '@medicare/shared';

/**
 * Schema for the query string of the prescription lists.
 *
 * Unknown parameters are stripped, invalid values fail with a
 * VALIDATION_ERROR and every numeric value is bounded, so a client can
 * never request an unbounded page.
 */
export const prescriptionListQuerySchema = z.object({
  status: z
    .enum(PRESCRIPTION_STATUS_VALUES, { error: 'Unknown prescription status' })
    .optional(),
  page: z.coerce
    .number()
    .int('The page must be a whole number')
    .min(1, 'The page must be 1 or greater')
    .max(PRESCRIPTION_PAGINATION.MAX_PAGE, 'The page must be 1000 or lower')
    .default(PRESCRIPTION_PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int('The limit must be a whole number')
    .min(1, 'The limit must be 1 or greater')
    .max(PRESCRIPTION_PAGINATION.MAX_LIMIT, 'The limit must be 50 or lower')
    .default(PRESCRIPTION_PAGINATION.DEFAULT_LIMIT),
});

/**
 * The body of a review request.
 *
 * The schema is strict: an unknown key is rejected instead of ignored, so a
 * client can never smuggle the owner or the status of a prescription into a
 * review request.
 */
export const prescriptionReviewSchema = z
  .object({
    decision: z.enum(PRESCRIPTION_REVIEW_DECISION_VALUES, {
      error: 'The decision must be approve or reject',
    }),
    rejectionReason: z
      .string({ error: 'The rejection reason must be a string' })
      .trim()
      .min(
        PRESCRIPTION_REJECTION_REASON_MIN_LENGTH,
        'The rejection reason must be at least ' +
          PRESCRIPTION_REJECTION_REASON_MIN_LENGTH +
          ' characters long',
      )
      .max(
        PRESCRIPTION_REJECTION_REASON_MAX_LENGTH,
        'The rejection reason must be at most ' +
          PRESCRIPTION_REJECTION_REASON_MAX_LENGTH +
          ' characters long',
      )
      .optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.decision === 'reject' && !value.rejectionReason) {
      ctx.addIssue({
        code: 'custom',
        path: ['rejectionReason'],
        message: 'A rejection needs a reason the customer can act on.',
      });
    }

    if (value.decision === 'approve' && value.rejectionReason) {
      ctx.addIssue({
        code: 'custom',
        path: ['rejectionReason'],
        message: 'An approval cannot carry a rejection reason.',
      });
    }
  });

/** Validates and normalises the raw query of a prescription request. */
export function parsePrescriptionListQuery(raw) {
  const result = prescriptionListQuerySchema.safeParse(raw);

  if (!result.success) {
    throw result.error;
  }

  return {
    status: result.data.status ?? null,
    page: result.data.page,
    limit: result.data.limit,
  };
}
