import busboy from 'busboy';

import { PRESCRIPTION_UPLOAD_FIELD_NAME } from '@medicare/shared';

import { getEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * The multipart fields a client may send.
 *
 * The list is an allow list: a field that tries to set the owner, the
 * status or the review outcome of the prescription is refused instead of
 * being silently ignored.
 */
const ALLOWED_FIELDS = new Set([PRESCRIPTION_UPLOAD_FIELD_NAME, 'replacesPrescriptionId']);

/** Maximum size of a plain form field. */
const MAX_FIELD_SIZE = 1024;

/**
 * Reads a multipart prescription upload.
 *
 * The parser is deliberately strict: exactly one file is accepted, the
 * upload is cut off at the configured size limit and every field that is
 * not on the allow list is refused. The bytes are only kept in memory for
 * the duration of the request, and they are never written to a temporary
 * file that could be served later.
 */
export const parsePrescriptionUpload = (req, _res, next) => {
  const env = getEnv();
  const contentType = req.get('content-type');

  if (!contentType || !contentType.toLowerCase().startsWith('multipart/form-data')) {
    next(
      new ApiError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Upload the prescription as multipart form data.',
      ),
    );
    return;
  }

  let parser;

  try {
    parser = busboy({
      headers: req.headers,
      limits: {
        files: 1,
        fields: 8,
        fieldSize: MAX_FIELD_SIZE,
        fileSize: env.PRESCRIPTION_MAX_FILE_SIZE_BYTES,
      },
    });
  } catch {
    next(
      new ApiError(
        400,
        'INVALID_UPLOAD_REQUEST',
        'The upload could not be read. Send the prescription as multipart form data.',
      ),
    );
    return;
  }

  const chunks = [];
  const fields = {};
  let receivedBytes = 0;
  let fileCount = 0;
  let failure = null;
  let finished = false;

  const fail = (error) => {
    if (!failure) {
      failure = error;
    }
  };

  parser.on('file', (fieldName, file, info) => {
    fileCount += 1;

    if (fieldName !== PRESCRIPTION_UPLOAD_FIELD_NAME) {
      fail(
        new ApiError(
          400,
          'INVALID_UPLOAD_FIELD',
          'Send the prescription in the "' +
            PRESCRIPTION_UPLOAD_FIELD_NAME +
            '" field.',
        ),
      );
      file.resume();
      return;
    }

    if (fileCount > 1) {
      fail(
        new ApiError(
          400,
          'TOO_MANY_FILES',
          'Upload exactly one prescription document per request.',
        ),
      );
      file.resume();
      return;
    }

    file.on('data', (chunk) => {
      receivedBytes += chunk.byteLength;
      chunks.push(chunk);
    });

    file.on('limit', () => {
      fail(
        new ApiError(
          413,
          'PRESCRIPTION_FILE_TOO_LARGE',
          'The prescription document is larger than the allowed maximum.',
        ),
      );
    });

    file.on('error', () => {
      fail(
        new ApiError(400, 'INVALID_UPLOAD_REQUEST', 'The upload could not be read.'),
      );
    });

    // The metadata is captured, but it is only trusted after the content was
    // checked against the magic bytes of the format.
    req.prescriptionUploadMeta = {
      originalFileName: info.filename ?? 'prescription',
      declaredMimeType: info.mimeType,
    };
  });

  parser.on('field', (fieldName, value) => {
    if (!ALLOWED_FIELDS.has(fieldName)) {
      fail(
        new ApiError(
          400,
          'INVALID_UPLOAD_FIELD',
          'The form contains a field that is not accepted: ' + fieldName + '.',
        ),
      );
      return;
    }

    fields[fieldName] = value;
  });

  parser.on('error', () => {
    fail(new ApiError(400, 'INVALID_UPLOAD_REQUEST', 'The upload could not be read.'));
  });

  parser.on('close', () => {
    if (finished) {
      return;
    }

    finished = true;

    if (failure) {
      next(failure);
      return;
    }

    if (fileCount === 0) {
      next(
        new ApiError(
          400,
          'PRESCRIPTION_FILE_MISSING',
          'Choose a prescription document to upload.',
        ),
      );
      return;
    }

    const meta = req.prescriptionUploadMeta;

    if (!meta) {
      next(
        new ApiError(
          400,
          'PRESCRIPTION_FILE_MISSING',
          'Choose a prescription document to upload.',
        ),
      );
      return;
    }

    req.prescriptionUpload = {
      originalFileName: meta.originalFileName,
      declaredMimeType: meta.declaredMimeType,
      content: Buffer.concat(chunks),
      size: receivedBytes,
    };
    req.prescriptionUploadFields = fields;

    next();
  });

  req.on('aborted', () => {
    if (!finished) {
      finished = true;
      fail(new ApiError(400, 'UPLOAD_ABORTED', 'The upload was interrupted.'));
    }
  });

  req.pipe(parser);
};
