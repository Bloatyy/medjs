import { REVIEW_ROUTES } from '@medicare/shared';

import { apiRequest } from './apiClient';
import { csrfRequest } from './auth';

/** The newest customer reviews; readable without a session. */
export async function listReviews(signal) {
  const response = await apiRequest(
    REVIEW_ROUTES.collection,
    signal ? { signal } : {},
  );

  return response.data.reviews;
}

/**
 * Writes (or replaces) the review of the signed-in customer. The author is
 * taken from the session by the API, so the body carries the review only.
 */
export async function submitReview(input) {
  const data = await csrfRequest(REVIEW_ROUTES.collection, {
    method: 'POST',
    body: JSON.stringify(input),
  });

  return data.review;
}
