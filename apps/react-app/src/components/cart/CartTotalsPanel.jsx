import { formatCurrency } from '@medicare/shared';

/**
 * The totals of a cart.
 *
 * Every number comes from the API, so the panel never shows a total the
 * server would refuse.
 */
export function CartTotalsPanel({
  totals,
  actionLabel,
  actionHref,
  isActionDisabled = false,
}) {
  return (
    <div className="mc-cart-totals">
      <div className="mc-cart-totals__row">
        <span>Items</span>
        <span>{totals.itemCount}</span>
      </div>

      <div className="mc-cart-totals__row">
        <span>Subtotal</span>
        <span>{formatCurrency(totals.subtotal)}</span>
      </div>

      <div className="mc-cart-totals__row">
        <span>Delivery</span>
        <span>{totals.shipping === 0 ? 'Free' : formatCurrency(totals.shipping)}</span>
      </div>

      <div className="mc-cart-totals__row mc-cart-totals__row--total">
        <span>Total</span>
        <span>{formatCurrency(totals.total)}</span>
      </div>

      {actionLabel && actionHref ? (
        <a
          className={
            'mc-btn mc-btn--primary mc-btn--md mc-btn--block' +
            (isActionDisabled ? ' mc-btn--disabled' : '')
          }
          href={actionHref}
          aria-disabled={isActionDisabled ? true : undefined}
        >
          <span className="mc-btn__label">{actionLabel}</span>
        </a>
      ) : null}
    </div>
  );
}
