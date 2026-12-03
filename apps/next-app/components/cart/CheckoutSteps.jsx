'use client';

import { Check } from 'lucide-react';

const STEPS = ['Cart', 'Delivery & payment', 'Confirmation'];

/**
 * Shows where the customer is between the cart and the placed order, so the
 * checkout never feels open-ended.
 */
export function CheckoutSteps({ current }) {
  return (
    <ol className="mc-checkout-steps" aria-label="Checkout progress">
      {STEPS.map((label, index) => {
        const position = index + 1;
        const state = position < current ? 'done' : position === current ? 'current' : 'todo';

        return (
          <li
            key={label}
            className={'mc-checkout-steps__item mc-checkout-steps__item--' + state}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="mc-checkout-steps__marker" aria-hidden="true">
              {state === 'done' ? <Check size={14} strokeWidth={3} /> : position}
            </span>
            <span className="mc-checkout-steps__label">
              {label}
              {state === 'done' ? <span className="mc-visually-hidden"> (completed)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
