'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';

import { reorderItems } from '../../lib/cartClient';
import { useCart } from '../cart/CartContext';
import { useToast } from '../toast/ToastContext';

/**
 * Puts the medicines of a past order back in the cart, so a repeat
 * purchase is one click instead of a new search for every item.
 */
export function ReorderButton({ items, variant = 'soft', size = 'sm' }) {
  const { applyCart } = useCart();
  const { showToast } = useToast();
  const [isBusy, setIsBusy] = useState(false);

  const handleReorder = async () => {
    if (isBusy) {
      return;
    }

    setIsBusy(true);

    try {
      const { cart, skipped } = await reorderItems(items);

      if (cart) {
        applyCart(cart);
      }

      const added = items.length - skipped.length;

      if (added === 0) {
        showToast({
          tone: 'error',
          title: 'Nothing could be added',
          description: skipped[0]?.reason ?? 'These medicines are not available right now.',
        });
      } else {
        showToast({
          title:
            added === 1 ? '1 medicine added to your cart' : added + ' medicines added to your cart',
          description:
            skipped.length > 0
              ? 'Unavailable: ' + skipped.map((item) => item.name).join(', ')
              : 'Review the quantities before you check out.',
          action: { label: 'View cart', href: '/cart' },
        });
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <button
      className={'mc-btn mc-btn--' + variant + ' mc-btn--' + size}
      type="button"
      disabled={isBusy || items.length === 0}
      onClick={() => void handleReorder()}
    >
      <span className="mc-btn__icon" aria-hidden="true">
        <RotateCcw size={14} />
      </span>
      <span className="mc-btn__label">{isBusy ? 'Adding…' : 'Order again'}</span>
    </button>
  );
}
