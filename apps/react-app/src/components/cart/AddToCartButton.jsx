import { useEffect, useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';

import { useAuth } from '../../auth/authContext';
import { useAuthPrompt } from '../../auth/authPromptContext';
import { useCart } from '../../cart/cartContext';
import { buildCartHash } from '../../router/routes';
import { addCartItem } from '../../services/cart';
import { useToast } from '../../toast/toastContext';
import { Button } from '../ui/Button';

/** How long the button shows its "Added" confirmation. */
const ADDED_STATE_MS = 1800;

/**
 * Adds a medicine to the cart of the customer.
 *
 * The button asks the API to change the cart; it never changes a price or a
 * quantity on its own. Only a customer owns a cart, so an anonymous visitor
 * who clicks it gets the centred sign-in / sign-up prompt, which brings them
 * back to this page afterwards.
 *
 * Success is confirmed twice: the button itself flips to "Added" for a
 * moment (feedback where the customer is looking) and a toast offers the
 * next step, "View cart", without forcing a page change.
 */
export function AddToCartButton({
  medicine,
  quantity = 1,
  variant = 'primary',
  size = 'md',
  block = false,
}) {
  const { status, user } = useAuth();
  const { applyCart } = useCart();
  const { showToast } = useToast();
  const { openAuthPrompt } = useAuthPrompt();
  const [isAdding, setIsAdding] = useState(false);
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
      <Button
        variant={variant}
        size={size}
        block={block}
        disabled={isOutOfStock}
        onClick={() =>
          openAuthPrompt({
            message: 'Sign in or create a free account to add ' + medicine.name + ' to your cart.',
          })
        }
        iconLeft={<ShoppingBag size={16} />}
      >
        {isOutOfStock ? 'Out of stock' : 'Add to cart'}
      </Button>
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
        action: { label: 'View cart', href: buildCartHash() },
      });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The medicine could not be added.');
    } finally {
      setIsAdding(false);
    }
  };

  const label = isAdding
    ? 'Adding…'
    : justAdded
      ? 'Added'
      : isOutOfStock
        ? 'Out of stock'
        : 'Add to cart';

  return (
    <div className="mc-cart-action">
      <Button
        className={justAdded ? 'is-success' : undefined}
        variant={variant}
        size={size}
        block={block}
        disabled={isAdding || isOutOfStock || !isCustomer}
        onClick={() => void handleAdd()}
        iconLeft={
          isAdding ? undefined : justAdded ? <Check size={16} /> : <ShoppingBag size={16} />
        }
      >
        {label}
      </Button>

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
