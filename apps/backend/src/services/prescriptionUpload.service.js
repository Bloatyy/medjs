import {
  getFileExtension,
  isAllowedPrescriptionExtension,
  isPrescriptionFileType,
} from '@medicare/shared';

import { getEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import {
  detectPrescriptionFileType,
  getExtensionForMimeType,
  getMimeTypeForExtension,
} from './fileSignature.js';

/**
 * Removes everything from a file name that has no business in a document
 * listing: path separators, control characters and shell metacharacters.
 *
 * The name is only ever displayed, never used as a path, but a clean name
 * keeps a hostile upload from confusing the interface or the logs.
 */
export function sanitizeOriginalFileName(value) {
  const withoutPath = value.split(/[\\/]/).pop() ?? '';
  const cleaned = removeControlCharacters(withoutPath)
    .replace(/[^A-Za-z0-9._\- ]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 180);

  return cleaned.length > 0 ? cleaned : 'prescription';
}

/**
 * Removes the control characters of a string.
 *
 * The characters are filtered by their code point instead of by a regular
 * expression, because a literal control range in a pattern is easy to get
 * wrong and hard to review.
 */
function removeControlCharacters(value) {
  let result = '';

  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;

    if (codePoint < 0x20 || codePoint === 0x7f) {
      continue;
    }

    result += character;
  }

  return result;
}

/**
 * Validates an uploaded prescription.
 *
 * Three independent signals have to agree before a document is accepted:
 * the file extension, the MIME type the browser declared and the magic
 * bytes of the content itself. A mismatch is always an error, never a
 * warning.
 */
export function validatePrescriptionUpload(
  upload,
) {
  const env = getEnv();
  const extension = getFileExtension(upload.originalFileName);

  if (!upload.originalFileName.trim() || !isAllowedPrescriptionExtension(upload.originalFileName)) {
    throw new ApiError(
      400,
      'PRESCRIPTION_FILE_TYPE_UNSUPPORTED',
      'Upload a PDF, JPEG or PNG file.',
    );
  }

  if (!isPrescriptionFileType(upload.declaredMimeType)) {
    throw new ApiError(
      400,
      'PRESCRIPTION_FILE_TYPE_UNSUPPORTED',
      'Upload a PDF, JPEG or PNG file.',
    );
  }

  const mimeTypeForExtension = getMimeTypeForExtension(extension);

  if (mimeTypeForExtension !== upload.declaredMimeType) {
    throw new ApiError(
      400,
      'PRESCRIPTION_FILE_TYPE_MISMATCH',
      'The file extension and the file type do not match. Upload a PDF, JPEG or PNG file.',
    );
  }

  if (upload.size <= 0 || upload.content.byteLength === 0) {
    throw new ApiError(
      400,
      'PRESCRIPTION_FILE_EMPTY',
      'The selected file is empty.',
    );
  }

  if (
    upload.size > env.PRESCRIPTION_MAX_FILE_SIZE_BYTES ||
    upload.content.byteLength > env.PRESCRIPTION_MAX_FILE_SIZE_BYTES
  ) {
    throw new ApiError(
      413,
      'PRESCRIPTION_FILE_TOO_LARGE',
      'The prescription document is larger than the allowed maximum.',
    );
  }

  const detected = detectPrescriptionFileType(upload.content);

  if (detected === null) {
    throw new ApiError(
      400,
      'PRESCRIPTION_FILE_SIGNATURE_INVALID',
      'The uploaded file is not a valid PDF, JPEG or PNG document.',
    );
  }

  if (detected !== upload.declaredMimeType) {
    throw new ApiError(
      400,
      'PRESCRIPTION_FILE_SIGNATURE_MISMATCH',
      'The content of the uploaded file does not match its file type.',
    );
  }

  return {
    originalFileName: sanitizeOriginalFileName(upload.originalFileName),
    mimeType: detected,
    fileSize: upload.content.byteLength,
    extension: getExtensionForMimeType(detected),
    content: upload.content,
  };
}
