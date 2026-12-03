import { buildApiUrl, catalogQueryToParams } from '@medicare/shared';

/**
 * Base URL of the MediCare+ Express API.
 *
 * The catalogue is always read through the Express API — the Next.js app
 * never connects to MongoDB itself and never receives database credentials.
 */
export const API_BASE_URL = (
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  'http://localhost:4000'
).replace(/\/+$/, '');

/**
 * Base URL of the Express API as the browser sees it.
 *
 * The browser calls the API directly, so this URL has to be reachable from
 * the outside and it has to be listed in CORS_ORIGINS.
 */
export const PUBLIC_API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.API_BASE_URL ??
  'http://localhost:4000'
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

/** Reads a payload from the Express API and unwraps the shared envelope. */
export async function apiRequest(
  path,
  options = {},
) {
  const response = await fetch(buildApiUrl(options.baseUrl ?? API_BASE_URL, path), {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(options.cookie ? { cookie: options.cookie } : {}),
      ...(options.headers ?? {}),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    ...(options.credentials ? { credentials: options.credentials } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
    cache: 'no-store',
  });

  let payload;

  try {
    payload = (await response.json());
  } catch {
    throw new ApiRequestError(
      'The MediCare+ API returned an unreadable response.',
      response.status,
    );
  }

  if (!response.ok || !payload.success) {
    throw new ApiRequestError(
      payload.success ? 'The MediCare+ API returned ' + response.status : payload.error.message,
      response.status,
      payload.success ? undefined : payload.error.code,
    );
  }

  return payload.data;
}

function toQueryString(query) {
  return new URLSearchParams(catalogQueryToParams(query)).toString();
}

/** Reads a page of the medicine catalogue. */
export async function listMedicines(query) {
  const search = toQueryString(query);

  return apiRequest('/medicines' + (search ? '?' + search : ''));
}

/** Reads the catalogue categories together with their live counts. */
export async function listMedicineCategories() {
  return apiRequest('/medicines/categories');
}

/** Reads a single medicine by its slug. */
export async function getMedicineBySlug(slug) {
  return apiRequest('/medicines/slug/' + encodeURIComponent(slug));
}
