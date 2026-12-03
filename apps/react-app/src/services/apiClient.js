import { buildApiUrl } from '@medicare/shared';

/**
 * Base URL of the MediCare+ Express API.
 *
 * The value points at the origin of the API. The API prefix is added by
 * buildApiUrl(), so the configured value may also include it.
 */
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000'
).replace(/\/+$/, '');

export class ApiRequestError extends Error {
  status;
  /** The machine readable error code of the API, when there was one. */
  code;

  constructor(message, status, code) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

/**
 * True when the body is a multipart payload.
 *
 * The browser has to set the content type of a multipart request itself,
 * because only it knows the boundary of the form, so the header must not be
 * sent by the client.
 */
function isMultipartBody(body) {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

/**
 * Thin typed wrapper around fetch for the shared API envelope.
 *
 * Network failures and unreadable responses are translated into an
 * ApiRequestError, so the UI only has to deal with one failure type. The
 * abort signal of the caller is passed straight through, which lets a
 * superseded request be cancelled.
 */
export async function apiRequest(
  path,
  init = {},
) {
  let response;

  try {
    response = await fetch(buildApiUrl(API_BASE_URL, path), {
      ...init,
      // The API authenticates with an HTTP-only cookie, so every request
      // has to send the credentials of the current origin.
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(init.body && !isMultipartBody(init.body) ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiRequestError(
      'The MediCare+ API could not be reached. Make sure the backend is running.',
      0,
    );
  }

  let payload;

  try {
    payload = (await response.json());
  } catch {
    throw new ApiRequestError(
      'The API returned a response that could not be read as JSON.',
      response.status,
    );
  }

  if (!response.ok || !payload.success) {
    throw new ApiRequestError(
      payload.success ? 'Request failed with status ' + response.status : payload.error.message,
      response.status,
      payload.success ? undefined : payload.error.code,
    );
  }

  return payload;
}
