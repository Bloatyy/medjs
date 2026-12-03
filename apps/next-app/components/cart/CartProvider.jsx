'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { USER_ROLES } from '@medicare/shared';

import { useAuth } from '../auth/AuthContext';
import { getCart } from '../../lib/cartClient';
import { CartContext } from './CartContext';

/**
 * Owns the cart of the signed-in customer.
 *
 * The cart lives on the server: the provider reads it from the API and
 * hands it to the navigation and to the cart page. Only a customer has a
 * cart, so the provider stays empty for a pharmacist and an administrator.
 */
export function CartProvider({ children }) {
  const { status, user } = useAuth();
  const [cart, setCart] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const isCustomer =
    status === 'authenticated' && user !== null && user.role === USER_ROLES.CUSTOMER;

  useEffect(() => {
    if (!isCustomer) {
      setCart(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    setIsLoading(true);
    setError(null);

    getCart()
      .then((payload) => {
        if (!cancelled) {
          setCart(payload);
          setIsLoading(false);
        }
      })
      .catch((cause) => {
        if (cancelled) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The cart could not be loaded.');
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isCustomer, user?.id, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const applyCart = useCallback((next) => {
    setCart(next);
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      cart,
      itemCount: cart?.totals.itemCount ?? 0,
      isLoading,
      error,
      reload,
      applyCart,
    }),
    [cart, isLoading, error, reload, applyCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
