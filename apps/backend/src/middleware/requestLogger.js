

/**
 * Small development request logger.
 *
 * Logs one line per request with method, path, status code and duration.
 * It is only mounted outside of the test environment.
 */
export function requestLogger() {
  return (req, res, next) => {
    const startedAt = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms`);
    });

    next();
  };
}
