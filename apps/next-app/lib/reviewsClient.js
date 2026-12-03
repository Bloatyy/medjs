import { REVIEW_ROUTES } from '@medicare/shared';

import { apiRequest, PUBLIC_API_BASE_URL } from './api';
import { csrfRequest } from './cartClient';

/** The newest customer reviews; readable without a session. */
export async function listReviews(signal) {
  const data = await apiRequest(REVIEW_ROUTES.collection, {
    baseUrl: PUBLIC_API_BASE_URL,
    credentials: 'include',
    ...(signal ? { signal } : {}),
  });

  return data.reviews;
}

/**
 * Writes (or replaces) the review of the signed-in customer. The author is
 * taken from the session by the API, so the body carries the review only.
 */
export async function submitReview(input) {
  const data = await csrfRequest(REVIEW_ROUTES.collection, {
    method: 'POST',
    body: input,
  });

  return data.review;
}
