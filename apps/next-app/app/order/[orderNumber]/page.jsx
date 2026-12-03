
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Banknote, CheckCircle2, ClipboardCheck, MapPin, PackageCheck, Truck } from 'lucide-react';

import {
  formatCurrency,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@medicare/shared';

import { CheckoutSteps } from '../../../components/cart/CheckoutSteps';
import { SiteHeader } from '../../../components/SiteHeader';
import { getServerOrder } from '../../../lib/cart';
import { getServerUser } from '../../../lib/session';

export const metadata = {
  title: 'Your order | MediCare+',
  description: 'The confirmation of the MediCare+ order you placed.',
};

/** The page depends on the session cookie, so it is never cached. */
export const dynamic = 'force-dynamic';

export default async function OrderPage({ params }) {
  const { orderNumber } = await params;

  // The API decides whether the visitor has a session. The redirect is only
  // a convenience: the protected data is never rendered without it.
  const user = await getServerUser();

  if (!user) {
    redirect('/login?next=/order/' + encodeURIComponent(orderNumber));
  }

  const order = await getServerOrder(orderNumber);

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <section className="mc-section mc-section--subtle">
          <div className="mc-container">
            {!order ? (
              <div className="mc-state mc-state--error" role="alert">
                <h1 className="mc-state__title">The order could not be found</h1>
                <p className="mc-state__description">
                  This order does not exist, or it belongs to another account.
                </p>
                <Link className="mc-btn mc-btn--soft mc-btn--sm" href="/catalog">
                  <span className="mc-btn__label">Back to the catalogue</span>
                </Link>
              </div>
            ) : (
              <article className="mc-confirmation">
                <CheckoutSteps current={3} />

                <div className="mc-confirmation__header">
                  <CheckCircle2 size={32} aria-hidden="true" />
                  <div>
                    <span className="mc-eyebrow">Thank you for your order</span>
                    <h1 className="mc-page-title">Your order is confirmed</h1>
                    <p className="mc-page-lead">
                      The order number is{' '}
                      <strong className="mc-confirmation__number">{order.orderNumber}</strong>. Keep
                      it for your records.
                    </p>
                  </div>
                </div>

                <div className="mc-confirmation__meta">
                  <span className="mc-badge mc-badge--accent">
                    <PackageCheck size={13} aria-hidden="true" />
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                  <span className="mc-badge">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                  <span className="mc-badge">{PAYMENT_STATUS_LABELS[order.paymentStatus]}</span>
                </div>

                <ol className="mc-next-steps" aria-label="What happens next">
                  <li className="mc-next-steps__item">
                    <span className="mc-next-steps__icon" aria-hidden="true">
                      <ClipboardCheck size={20} />
                    </span>
                    <span className="mc-next-steps__title">Pharmacist check</span>
                    <span className="mc-next-steps__text">
                      {order.items.some((item) => item.requiresPrescription)
                        ? 'A pharmacist verifies your prescription and your order.'
                        : 'A pharmacist reviews and confirms your order.'}
                    </span>
                  </li>
                  <li className="mc-next-steps__item">
                    <span className="mc-next-steps__icon" aria-hidden="true">
                      <Truck size={20} />
                    </span>
                    <span className="mc-next-steps__title">Packed and dispatched</span>
                    <span className="mc-next-steps__text">
                      Follow every step on the order page as it happens.
                    </span>
                  </li>
                  <li className="mc-next-steps__item">
                    <span className="mc-next-steps__icon" aria-hidden="true">
                      <Banknote size={20} />
                    </span>
                    <span className="mc-next-steps__title">
                      {order.paymentStatus === 'paid' ? 'Payment received' : 'Pay on delivery'}
                    </span>
                    <span className="mc-next-steps__text">
                      {order.paymentStatus === 'paid'
                        ? `${formatCurrency(order.total)} paid online${order.paymentReference ? ` (${order.paymentReference})` : ''}.`
                        : `${formatCurrency(order.total)} is collected when your medicines arrive.`}
                    </span>
                  </li>
                </ol>

                <section className="mc-confirmation__panel" aria-labelledby="confirmation-items">
                  <h2 className="mc-account__section-title" id="confirmation-items">
                    What you ordered
                  </h2>

                  <ul className="mc-confirmation__items">
                    {order.items.map((item) => (
                      <li className="mc-confirmation__item" key={item.medicineId}>
                        <span>
                          {item.name} <span className="mc-form-note">x {item.quantity}</span>
                        </span>
                        <span>{formatCurrency(item.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mc-confirmation__totals">
                    <div>
                      <span>Subtotal</span>
                      <span>{formatCurrency(order.subtotal)}</span>
                    </div>
                    <div>
                      <span>Delivery</span>
                      <span>{order.shipping === 0 ? 'Free' : formatCurrency(order.shipping)}</span>
                    </div>
                    <div className="mc-confirmation__total">
                      <span>Total</span>
                      <span>{formatCurrency(order.total)}</span>
                    </div>
                  </div>
                </section>

                <section className="mc-confirmation__panel" aria-labelledby="confirmation-address">
                  <h2 className="mc-account__section-title" id="confirmation-address">
                    Delivery address
                  </h2>

                  <p className="mc-confirmation__address">
                    <MapPin size={16} aria-hidden="true" />
                    <span>
                      {order.deliveryAddress.fullName}
                      <br />
                      {order.deliveryAddress.line1}
                      {order.deliveryAddress.line2 ? (
                        <>
                          <br />
                          {order.deliveryAddress.line2}
                        </>
                      ) : null}
                      <br />
                      {order.deliveryAddress.city}, {order.deliveryAddress.state}{' '}
                      {order.deliveryAddress.postalCode}
                      <br />
                      {order.deliveryAddress.country}
                      <br />
                      {order.deliveryAddress.phone}
                    </span>
                  </p>
                </section>

                <div className="mc-confirmation__actions">
                  <Link
                    className="mc-btn mc-btn--primary mc-btn--md"
                    href={'/orders/' + encodeURIComponent(order.orderNumber)}
                  >
                    <span className="mc-btn__icon" aria-hidden="true">
                      <PackageCheck size={16} />
                    </span>
                    <span className="mc-btn__label">Track this order</span>
                  </Link>
                  <Link className="mc-btn mc-btn--secondary mc-btn--md" href="/catalog">
                    <span className="mc-btn__label">Back to the catalogue</span>
                  </Link>
                </div>
              </article>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
