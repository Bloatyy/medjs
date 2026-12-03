import { PRESCRIPTION_FILE_TYPES } from '@medicare/shared';

/**
 * The magic bytes of the supported document formats.
 *
 * The browser tells the server what it thinks it uploaded, but the bytes
 * themselves are the only trustworthy evidence. A file that only claims to
 * be a PDF is not a PDF.
 */
const SIGNATURES = [
  // %PDF-
  { mimeType: PRESCRIPTION_FILE_TYPES.PDF, bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  // JPEG start of image marker
  { mimeType: PRESCRIPTION_FILE_TYPES.JPEG, bytes: [0xff, 0xd8, 0xff] },
  // PNG signature
  {
    mimeType: PRESCRIPTION_FILE_TYPES.PNG,
    bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
];

/** The extension that belongs to a MIME type. */
const EXTENSION_BY_MIME_TYPE = {
  [PRESCRIPTION_FILE_TYPES.PDF]: '.pdf',
  [PRESCRIPTION_FILE_TYPES.JPEG]: '.jpg',
  [PRESCRIPTION_FILE_TYPES.PNG]: '.png',
};

/** The MIME type that belongs to a file extension. */
const MIME_TYPE_BY_EXTENSION = {
  '.pdf': PRESCRIPTION_FILE_TYPES.PDF,
  '.jpg': PRESCRIPTION_FILE_TYPES.JPEG,
  '.jpeg': PRESCRIPTION_FILE_TYPES.JPEG,
  '.png': PRESCRIPTION_FILE_TYPES.PNG,
};

/**
 * Detects the real format of a document from its first bytes.
 *
 * Returns null when the content matches none of the supported formats.
 */
export function detectPrescriptionFileType(content) {
  for (const signature of SIGNATURES) {
    if (content.byteLength < signature.bytes.length) {
      continue;
    }

    const matches = signature.bytes.every(
      (byte, index) => content[index] === byte,
    );

    if (matches) {
      return signature.mimeType;
    }
  }

  return null;
}

/** The extension that belongs to a MIME type. */
export function getExtensionForMimeType(mimeType) {
  return EXTENSION_BY_MIME_TYPE[mimeType];
}

/**
 * The MIME type that belongs to a file extension.
 *
 * Returns null for every extension that is not supported.
 */
export function getMimeTypeForExtension(extension) {
  return MIME_TYPE_BY_EXTENSION[extension.toLowerCase()] ?? null;
}
