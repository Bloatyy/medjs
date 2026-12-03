import { cookies } from 'next/headers';

import { CART_ROUTES, CHECKOUT_ROUTES } from '@medicare/shared';

import { apiRequest } from './api';

/**
 * Reads the cart of the customer on the server.
 *
 * The cookie of the request is forwarded to the API, which decides whose
 * cart is served. The browser never names a cart, so a customer can never
 * reach the cart of somebody else.
 */
export async function getServerCart() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    return await apiRequest(CART_ROUTES.collection, { cookie });
  } catch {
    return null;
  }
}

/** Reads the summary of the checkout on the server. */
export async function getServerCheckoutSummary() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    return await apiRequest(CHECKOUT_ROUTES.summary, { cookie });
  } catch {
    return null;
  }
}

/** Reads one order of the signed-in customer on the server. */
export async function getServerOrder(orderNumber) {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    const data = await apiRequest('/orders/' + encodeURIComponent(orderNumber), {
      cookie,
    });

    return data.order;
  } catch {
    return null;
  }
}
