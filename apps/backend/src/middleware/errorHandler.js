
import mongoose from 'mongoose';
import { ZodError } from 'zod';

import { ApiError } from '../utils/ApiError.js';

/**
 * True when the body of the request could not be parsed as JSON.
 *
 * The JSON body parser of Express reports a broken body with a SyntaxError
 * that carries the type 'entity.parse.failed'. It is a mistake of the
 * client, not a failure of the server, so it is answered with a validation
 * error instead of an internal error.
 */
function isMalformedJsonBody(error) {
  if (!(error instanceof SyntaxError)) {
    return false;
  }

  const candidate = error;

  return candidate.type === 'entity.parse.failed' || candidate.status === 400;
}

/** Centralised error handler — every error leaves the API as a JSON envelope. */
export function errorHandler(
  error,
  req,
  res,
  next,
) {
  if (res.headersSent) {
    next(error);
    return;
  }

  const payload = toErrorPayload(error);
  const statusCode = resolveStatusCode(error);

  if (statusCode >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, error);
  }

  res.status(statusCode).json({
    success: false,
    error: payload,
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}

function toErrorPayload(error) {
  if (isMalformedJsonBody(error)) {
    return {
      code: 'VALIDATION_ERROR',
      message: 'The request body is not valid JSON.',
    };
  }

  if (error instanceof ApiError) {
    return {
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details }),
    };
  }

  if (error instanceof ZodError) {
    return {
      code: 'VALIDATION_ERROR',
      message: 'The request payload failed validation.',
      details: error.issues,
    };
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return {
      code: 'VALIDATION_ERROR',
      message: 'The request payload failed validation.',
      details: Object.values(error.errors).map((issue) => issue.message),
    };
  }

  return {
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Something went wrong while handling the request.',
  };
}

/**
 * Maps an error onto an HTTP status code.
 *
 * An ApiError carries its own status, a Zod validation failure is always a
 * bad request and everything else is an unexpected server error.
 */
function resolveStatusCode(error) {
  if (isMalformedJsonBody(error)) {
    return 400;
  }

  if (error instanceof ApiError) {
    return error.statusCode;
  }

  if (error instanceof ZodError || error instanceof mongoose.Error.ValidationError) {
    return 400;
  }

  return 500;
}
