

/**
 * Wraps an async route handler so rejected promises reach the central error
 * handler instead of hanging the request.
 */
export function asyncHandler(
  handler,
) {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}
