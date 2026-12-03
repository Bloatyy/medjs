import { CART_ROUTES } from '@medicare/shared';

import { apiRequest } from './apiClient';
import { csrfRequest } from './auth';

/** Builds the path of the route of one cart line. */
function cartItemPath(medicineId) {
  return CART_ROUTES.item.replace(':medicineId', encodeURIComponent(medicineId));
}

/**
 * Cart access layer.
 *
 * Every function talks to the Express API and shares the response types of
 * the @medicare/shared package. The cart belongs to the signed-in customer:
 * the API decides which cart is served, the browser never names one.
 */
export async function getCart(signal) {
  const response = await apiRequest(CART_ROUTES.collection, signal ? { signal } : {});

  return response.data;
}

/**
 * Adds a medicine to the cart.
 *
 * The body carries the medicine and the quantity only: the price, the name
 * and the stock are read from the catalogue by the API.
 */
export async function addCartItem(medicineId, quantity) {
  return csrfRequest(CART_ROUTES.items, {
    method: 'POST',
    body: JSON.stringify({ medicineId, quantity }),
  });
}

/** Changes the quantity of one cart line. */
export async function updateCartItem(medicineId, quantity) {
  return csrfRequest(cartItemPath(medicineId), {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

/** Removes one medicine from the cart. */
export async function removeCartItem(medicineId) {
  return csrfRequest(cartItemPath(medicineId), { method: 'DELETE' });
}

/** Empties the cart. */
export async function clearCart() {
  return csrfRequest(CART_ROUTES.collection, { method: 'DELETE' });
}

/**
 * Adds every line of a past order to the cart again.
 *
 * Each line goes through the normal add-to-cart endpoint, so the API still
 * applies today's price, stock and cart limits. A line that fails (sold
 * out, withdrawn, cart full) is reported instead of aborting the others.
 * The lines are sent one after another because each answer is a full cart.
 */
export async function reorderItems(
  items,
) {
  let cart = null;
  const skipped = [];

  for (const item of items) {
    try {
      cart = await addCartItem(item.medicineId, item.quantity);
    } catch (error) {
      skipped.push({
        name: item.name,
        reason: error instanceof Error ? error.message : 'It could not be added.',
      });
    }
  }

  return { cart, skipped };
}
