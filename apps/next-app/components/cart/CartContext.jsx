'use client';

import { createContext, useContext } from 'react';

export const CartContext = createContext(null);

/** The empty cart, used when a component is rendered on its own. */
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
