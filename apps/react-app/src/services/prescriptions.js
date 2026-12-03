import {
  PHARMACIST_ROUTES,
  PRESCRIPTION_ROUTES,
  PRESCRIPTION_UPLOAD_FIELD_NAME,
} from '@medicare/shared';

import { API_BASE_URL, apiRequest, ApiRequestError } from './apiClient';
import { csrfRequest } from './auth';
import { buildApiUrl } from '@medicare/shared';

/**
 * Builds the query string of a prescription request.
 */
function toQueryString(options) {
  const params = new URLSearchParams();

  if (options.status) {
    params.set('status', options.status);
  }

  if (options.page) {
    params.set('page', String(options.page));
  }

  if (options.limit) {
    params.set('limit', String(options.limit));
  }

  const query = params.toString();

  return query ? '?' + query : '';
}

/** Reads the prescription history of the signed-in customer. */
export async function listMyPrescriptions(
  options = {},
  signal,
) {
  const response = await apiRequest(
    PRESCRIPTION_ROUTES.mine + toQueryString(options),
    signal ? { signal } : {},
  );

  return response.data;
}

/** Reads a single prescription. */
export async function getPrescription(
  id,
  signal,
) {
  const response = await apiRequest(
    '/prescriptions/' + encodeURIComponent(id),
    signal ? { signal } : {},
  );

  return response.data;
}

/**
 * Uploads a prescription document.
 *
 * The request is a multipart upload, so the browser sets the content type
 * and its boundary itself.
 */
export async function uploadPrescription(
  file,
  replacesPrescriptionId,
) {
  const form = new FormData();

  form.append(PRESCRIPTION_UPLOAD_FIELD_NAME, file, file.name);

  if (replacesPrescriptionId) {
    form.append('replacesPrescriptionId', replacesPrescriptionId);
  }

  const data = await csrfRequest(PRESCRIPTION_ROUTES.collection, {
    method: 'POST',
    body: form,
  });

  return data.prescription;
}

/** Reads the review queue of the pharmacist. */
export async function listPrescriptionQueue(
  options = {},
  signal,
) {
  const response = await apiRequest(
    PHARMACIST_ROUTES.prescriptions + toQueryString(options),
    signal ? { signal } : {},
  );

  return response.data;
}

/**
 * Approves or rejects a prescription.
 *
 * The decision is persisted by the API; the interface never decides on its
 * own.
 */
export async function reviewPrescription(
  id,
  input,
) {
  const path = '/pharmacist/prescriptions/' + encodeURIComponent(id) + '/review';
  const data = await csrfRequest(path, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

  return data.prescription;
}

/**
 * Downloads the private document of a prescription.
 *
 * The file is fetched with the credentials of the session and turned into
 * an object URL, so the document is never addressed by a public link.
 */
export async function fetchPrescriptionDocument(id, signal) {
  const url = buildApiUrl(API_BASE_URL, '/prescriptions/' + encodeURIComponent(id) + '/file');

  let response;

  try {
    response = await fetch(url, {
      credentials: 'include',
      headers: { Accept: 'application/pdf, image/jpeg, image/png' },
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiRequestError(
      'The prescription document could not be loaded. Please try again.',
      0,
    );
  }

  if (!response.ok) {
    throw new ApiRequestError(
      response.status === 404
        ? 'The prescription document could not be found.'
        : 'The prescription document could not be loaded.',
      response.status,
    );
  }

  return response.blob();
}
