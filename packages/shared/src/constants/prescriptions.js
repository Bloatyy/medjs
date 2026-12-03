/**
 * Controlled vocabulary of the MediCare+ prescription module.
 *
 * The API, both front ends and the tests read these values, so a status can
 * never drift between the server that stores it and the interface that
 * displays it.
 */

/** The lifecycle states of a prescription. */
export const PRESCRIPTION_STATUSES = {
  /** Uploaded and waiting for a pharmacist. */
  PENDING: 'pending',
  /** Reviewed and accepted by a pharmacist. */
  APPROVED: 'approved',
  /** Reviewed and refused; a rejection reason is always recorded. */
  REJECTED: 'rejected',
};

/** Ordered list of every valid status value. */
export const PRESCRIPTION_STATUS_VALUES = [
  PRESCRIPTION_STATUSES.PENDING,
  PRESCRIPTION_STATUSES.APPROVED,
  PRESCRIPTION_STATUSES.REJECTED,
];

/** Human readable label for every status, shared by both front ends. */
export const PRESCRIPTION_STATUS_LABELS = {
  [PRESCRIPTION_STATUSES.PENDING]: 'Awaiting review',
  [PRESCRIPTION_STATUSES.APPROVED]: 'Approved',
  [PRESCRIPTION_STATUSES.REJECTED]: 'Rejected',
};

/** The decisions a reviewer can submit. */
export const PRESCRIPTION_REVIEW_DECISIONS = {
  APPROVE: 'approve',
  REJECT: 'reject',
};

/** Ordered list of every valid review decision. */
export const PRESCRIPTION_REVIEW_DECISION_VALUES = [
  PRESCRIPTION_REVIEW_DECISIONS.APPROVE,
  PRESCRIPTION_REVIEW_DECISIONS.REJECT,
];

/**
 * The file formats a prescription may be uploaded in.
 *
 * The list is deliberately short: a prescription is either a PDF document or
 * a photograph of one, and nothing else. Both the API and the browser use
 * this list, so the interface never promises a format the server refuses.
 */
export const PRESCRIPTION_FILE_TYPES = {
  PDF: 'application/pdf',
  JPEG: 'image/jpeg',
  PNG: 'image/png',
};

/** Ordered list of every accepted MIME type. */
export const PRESCRIPTION_FILE_TYPE_VALUES = [
  PRESCRIPTION_FILE_TYPES.PDF,
  PRESCRIPTION_FILE_TYPES.JPEG,
  PRESCRIPTION_FILE_TYPES.PNG,
];

/** File extensions that belong to the accepted MIME types. */
export const PRESCRIPTION_FILE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

/** Maximum size of an uploaded prescription: 5 MB. */
export const PRESCRIPTION_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

/** Minimum number of bytes a valid file has to have. */
export const PRESCRIPTION_MIN_FILE_SIZE_BYTES = 1;

/** Name of the multipart form field that carries the uploaded document. */
export const PRESCRIPTION_UPLOAD_FIELD_NAME = 'file';

/** Shortest accepted rejection reason, in characters. */
export const PRESCRIPTION_REJECTION_REASON_MIN_LENGTH = 10;

/** Longest accepted rejection reason, in characters. */
export const PRESCRIPTION_REJECTION_REASON_MAX_LENGTH = 600;

/** Longest accepted original file name, in characters. */
export const PRESCRIPTION_FILE_NAME_MAX_LENGTH = 180;

/** Pagination bounds of the prescription lists. */
export const PRESCRIPTION_PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 50,
  /** Hard ceiling for the page number, so an absurd page value stays cheap. */
  MAX_PAGE: 1000,
};

/** Customer route paths (relative to the API prefix). */
export const PRESCRIPTION_ROUTES = {
  collection: '/prescriptions',
  mine: '/prescriptions/me',
  detail: '/prescriptions/:id',
  file: '/prescriptions/:id/file',
};

/** Pharmacist route paths (relative to the API prefix). */
export const PHARMACIST_ROUTES = {
  prescriptions: '/pharmacist/prescriptions',
  review: '/pharmacist/prescriptions/:id/review',
};

/**
 * Lifetime of a signed object-storage URL, in seconds.
 *
 * The URL is short enough that a leaked link stops working almost
 * immediately, and long enough for a browser to fetch the document once.
 */
export const PRESCRIPTION_SIGNED_URL_TTL_SECONDS = 120;
