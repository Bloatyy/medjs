import { cookies } from 'next/headers';

import { ORDER_ROUTES } from '@medicare/shared';

import { apiRequest } from './api';

/**
 * Reads the customer's orders on the server.
 *
 * Forwards the cookie of the request to the API, so the session is checked
 * by the server.
 */
export async function getServerOrders(page = 1, limit = 10) {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    const query = new URLSearchParams({ page: String(page), limit: String(limit), sort: 'desc' });
    return await apiRequest(ORDER_ROUTES.customerList + '?' + query.toString(), {
      cookie,
    });
  } catch {
    return null;
  }
}

/** Reads a customer order on the server. */
export async function getServerOrderDetail(idOrOrderNumber) {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    const data = await apiRequest(
      '/orders/' + encodeURIComponent(idOrOrderNumber),
      { cookie },
    );
    return data.order;
  } catch {
    return null;
  }
}

