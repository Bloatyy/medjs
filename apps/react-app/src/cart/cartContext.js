import { createContext, useContext } from 'react';

export const CartContext = createContext(null);

/**
 * The empty cart.
 *
 * A component can be rendered on its own - in a test or in a preview - so
 * the hook falls back to an empty cart instead of throwing.
 */
const EMPTY_CART = {
  cart: null,
  itemCount: 0,
  isLoading: false,
  error: null,
  reload: () => undefined,
  applyCart: () => undefined,
};

/** Reads the cart state of the storefront. */
export function useCart() {
  return useContext(CartContext) ?? EMPTY_CART;
}
