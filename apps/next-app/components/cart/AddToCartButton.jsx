'use client';

import { useEffect, useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';

import { useAuth } from '../auth/AuthContext';
import { useAuthPrompt } from '../auth/AuthPromptContext';
import { useCart } from './CartContext';
import { addCartItem } from '../../lib/cartClient';
import { useToast } from '../toast/ToastContext';

/** How long the button shows its "Added" confirmation. */
const ADDED_STATE_MS = 1800;

/**
 * Adds a medicine to the cart of the customer.
 *
 * The button asks the API to change the cart; it never changes a price or a
 * quantity on its own. An anonymous visitor is sent to the sign-in page,
 * because only a customer owns a cart.
 *
 * Success is confirmed twice: the button flips to "Added" for a moment and
 * a toast offers the next step, "View cart", without a page change.
 */
export function AddToCartButton({
  medicine,
  quantity = 1,
  size = 'sm',
  block = true,
}) {
  const { status, user } = useAuth();
  const { applyCart } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const { showToast } = useToast();
  const { openAuthPrompt } = useAuthPrompt();
  const [justAdded, setJustAdded] = useState(false);
  const [failure, setFailure] = useState(null);

  useEffect(() => {
    if (!justAdded) {
      return;
    }

    const timer = window.setTimeout(() => setJustAdded(false), ADDED_STATE_MS);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  const isCustomer = user !== null && user.role === 'customer';
  const isOutOfStock = medicine.stock < 1;

  if (status === 'anonymous') {
    return (
      // Only a customer owns a cart: a visitor gets the centred sign-in /
      // sign-up prompt, which brings them back to this page afterwards.
      <button
        className={'mc-btn mc-btn--primary mc-btn--' + size + (block ? ' mc-btn--block' : '')}
        type="button"
        disabled={isOutOfStock}
        onClick={() =>
          openAuthPrompt({
            message: 'Sign in or create a free account to add ' + medicine.name + ' to your cart.',
          })
        }
      >
        <span className="mc-btn__icon" aria-hidden="true">
          <ShoppingBag size={16} />
        </span>
        <span className="mc-btn__label">{isOutOfStock ? 'Out of stock' : 'Add to cart'}</span>
      </button>
    );
  }

  const handleAdd = async () => {
    if (isAdding) {
      return;
    }

    setIsAdding(true);
    setFailure(null);

    try {
      const cart = await addCartItem(medicine.id, quantity);

      applyCart(cart);
      setJustAdded(true);
      showToast({
        title: 'Added to your cart',
        description: medicine.name,
        action: { label: 'View cart', href: '/cart' },
      });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The medicine could not be added.');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="mc-cart-action">
      <button
        className={
          'mc-btn mc-btn--primary mc-btn--' +
          size +
          (block ? ' mc-btn--block' : '') +
          (justAdded ? ' is-success' : '')
        }
        type="button"
        disabled={isAdding || isOutOfStock || !isCustomer}
        onClick={() => void handleAdd()}
      >
        {!isAdding ? (
          <span className="mc-btn__icon" aria-hidden="true">
            {justAdded ? <Check size={16} /> : <ShoppingBag size={16} />}
          </span>
        ) : null}
        <span className="mc-btn__label">
          {isAdding
            ? 'Adding…'
            : justAdded
              ? 'Added'
              : isOutOfStock
                ? 'Out of stock'
                : 'Add to cart'}
        </span>
      </button>

      {justAdded ? (
        <p className="mc-visually-hidden" role="status">
          {medicine.name} was added to your cart.
        </p>
      ) : null}

      {failure ? (
        <p className="mc-form-field__error" role="alert">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
