

/**
 * Sends a successful payload using the shared response envelope.
 *
 * Every route uses this helper so the envelope stays identical across the
 * whole API.
 */
export function sendSuccess(res, statusCode, data) {
  res.status(statusCode).json({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}

