/** Customer review route paths (relative to the API prefix). */
export const REVIEW_ROUTES = {
  collection: '/reviews',
};

/**
 * Limits of a customer review.
 *
 * The API validates against these values and both storefronts use them for
 * the form, so the browser and the server always agree on what is allowed.
 */
export const REVIEW_LIMITS = {
  MIN_RATING: 1,
  MAX_RATING: 5,
  MIN_COMMENT_LENGTH: 10,
  MAX_COMMENT_LENGTH: 500,
  /** How many of the newest reviews the home page shows (one row of cards). */
  LIST_LIMIT: 3,
};
