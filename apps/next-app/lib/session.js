import { cookies } from 'next/headers';

import { AUTH_ROUTES } from '@medicare/shared';

import { apiRequest, ApiRequestError } from './api';

/**
 * Reads the session of the current visitor on the server.
 *
 * The cookie of the request is forwarded to the API, which is the only
 * authority: a redirect in the front end never replaces this check.
 */
export async function getServerUser() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    const data = await apiRequest(AUTH_ROUTES.me, { cookie });

    return data?.user ?? null;
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
      return null;
    }

    return null;
  }
}
