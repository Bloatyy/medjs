import { buildApiUrl, CSRF_HEADER_NAME, ORDER_ROUTES } from '@medicare/shared';

import { apiRequest, ApiRequestError, PUBLIC_API_BASE_URL } from './api';
import { ensureCsrfToken, fetchCsrfToken } from './authClient';

const BROWSER_OPTIONS = {
  baseUrl: PUBLIC_API_BASE_URL,
  credentials: 'include',
};

async function csrfRequest(path, init = {}) {
  const send = (token) =>
    apiRequest(path, {
      ...BROWSER_OPTIONS,
      ...init,
      headers: { ...(init.headers ?? {}), [CSRF_HEADER_NAME]: token },
    });

  try {
    return await send(await ensureCsrfToken());
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === 'CSRF_TOKEN_INVALID') {
      return await send(await fetchCsrfToken());
    }
    throw error;
  }
}

/**
 * The printable invoice of an order.
 *
 * It is opened as a normal browser navigation (the session cookie goes with
 * it), so the URL is built from the public API origin instead of a
 * hard-coded localhost address.
 */
export function buildInvoiceUrl(orderNumber) {
  return buildApiUrl(
    PUBLIC_API_BASE_URL,
    ORDER_ROUTES.customerInvoice.replace(':id', encodeURIComponent(orderNumber)),
  );
}

/** Cancels a customer order from the browser. */
export async function cancelOrder(idOrOrderNumber, reason) {
  const response = await csrfRequest(
    '/orders/' + encodeURIComponent(idOrOrderNumber) + '/cancel',
    {
      method: 'POST',
      body: { reason },
    },
  );

  return response.order;
}
