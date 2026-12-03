import { useEffect, useState } from 'react';

import {
  formatCurrency,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@medicare/shared';
import { Banknote, CheckCircle2, ClipboardCheck, MapPin, PackageCheck, Truck } from 'lucide-react';

import { useAuth } from '../auth/authContext';
import { CheckoutSteps } from '../components/cart/CheckoutSteps';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Badge } from '../components/ui/Badge';
import { ButtonLink } from '../components/ui/Button';
import { buildCatalogHash, buildLoginHash, buildOrderDetailHash } from '../router/routes';
import { getOrder } from '../services/checkout';

/**
 * The confirmation of a placed order.
 *
 * The order is read from the API, so the page shows the order that was
 * really stored and not a copy the browser kept.
 */
export function OrderConfirmationPage({ orderNumber }) {
  const { status: authStatus } = useAuth();
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (authStatus !== 'authenticated' || !orderNumber) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);
    setError(null);

    getOrder(orderNumber, controller.signal)
      .then((payload) => {
        setOrder(payload);
        setIsLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The order could not be loaded.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [authStatus, orderNumber]);

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="confirmation-heading">
          <Container>
            {authStatus === 'anonymous' ? (
              <div className="mc-account__locked">
                <p className="mc-account__locked-text">Sign in to see the order you placed.</p>
                <ButtonLink href={buildLoginHash()}>Sign in</ButtonLink>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isLoading ? (
              <p className="mc-catalog-status" role="status">
                Loading your order...
              </p>
            ) : null}

            {authStatus === 'authenticated' && !isLoading && error ? (
              <div className="mc-state mc-state--error" role="alert">
                <h2 className="mc-state__title">The order could not be found</h2>
                <p className="mc-state__description">{error}</p>
              </div>
            ) : null}

            {authStatus === 'authenticated' && !isLoading && !error && order ? (
              <article className="mc-confirmation">
                <CheckoutSteps current={3} />

                <div className="mc-confirmation__header">
                  <CheckCircle2 size={32} aria-hidden="true" />
                  <div>
                    <span className="mc-eyebrow">Thank you for your order</span>
                    <h1 className="mc-page-title" id="confirmation-heading">
                      Your order is confirmed
                    </h1>
                    <p className="mc-page-lead">
                      The order number is{' '}
                      <strong className="mc-confirmation__number">{order.orderNumber}</strong>. Keep
                      it for your records.
                    </p>
                  </div>
                </div>

                <div className="mc-confirmation__meta">
                  <Badge tone="accent" icon={<PackageCheck size={13} />}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </Badge>
                  <Badge tone="neutral">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</Badge>
                  <Badge tone="neutral">{PAYMENT_STATUS_LABELS[order.paymentStatus]}</Badge>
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
                    <span className="mc-next-steps__title">Pay on delivery</span>
                    <span className="mc-next-steps__text">
                      {formatCurrency(order.total)} is collected when your medicines arrive.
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
                          {item.name} <span className="mc-form-note">× {item.quantity}</span>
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
                  <ButtonLink
                    href={buildOrderDetailHash(order.orderNumber)}
                    iconLeft={<PackageCheck size={16} />}
                  >
                    Track this order
                  </ButtonLink>
                  <ButtonLink variant="secondary" href={buildCatalogHash({})}>
                    Back to the catalogue
                  </ButtonLink>
                </div>
              </article>
            ) : null}
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
