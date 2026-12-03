import { CART_LIMITS } from '../constants/cart.js';

/** The number of units of a list of cart lines. */
export function getCartItemCount(items) {
  return items.reduce(
    (total, item) => total + (Number.isFinite(item.quantity) ? item.quantity : 0),
    0,
  );
}

/** True when the value is a quantity a cart line may hold. */
export function isValidCartQuantity(value) {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= CART_LIMITS.MAX_ITEM_QUANTITY
  );
}

/**
 * Clamps a quantity into the range a cart line may hold.
 *
 * The storefront uses it for the stepper buttons; the API validates the
 * value again and refuses everything outside the range.
 */
export function clampCartQuantity(value) {
  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.min(Math.max(Math.trunc(value), 1), CART_LIMITS.MAX_ITEM_QUANTITY);
}
