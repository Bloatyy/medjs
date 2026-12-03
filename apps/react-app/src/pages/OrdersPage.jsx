import { useEffect, useState } from 'react';
import { Package, ChevronRight, AlertCircle, FileText } from 'lucide-react';

import { formatCurrency, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '@medicare/shared';

import { useAuth } from '../auth/authContext';
import { ReorderButton } from '../components/orders/ReorderButton';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { buildCatalogHash, buildLoginHash, buildOrderDetailHash } from '../router/routes';
import { buildInvoiceUrl, getCustomerOrders } from '../services/orders';

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function OrdersPage() {
  const { status: authStatus } = useAuth();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  // Bumped by "Retry" so the list is requested again even on the same page.
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (authStatus !== 'authenticated') {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    getCustomerOrders(page, 10, 'desc', controller.signal)
      .then((data) => {
        setOrders(data.orders);
        setPagination(data.pagination);
        setIsLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Could not load your orders.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [authStatus, page, reloadToken]);

  if (authStatus !== 'authenticated') {
    return (
      <>
        <Header />
        <main id="main-content">
          <Section tone="subtle">
            <Container narrow>
              <div className="mc-empty-state">
                <Package size={48} className="mc-empty-state__icon" />
                <h2 className="mc-empty-state__title">Please sign in to view your orders</h2>
                <p className="mc-empty-state__text">
                  Your order history and live delivery tracking are available on your account.
                </p>
                <ButtonLink href={buildLoginHash()}>Sign in</ButtonLink>
              </div>
            </Container>
          </Section>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main id="main-content">
        <Section tone="subtle">
          <Container>
            <div className="mc-orders-header">
              <div>
                <h1 className="mc-page-title">My Orders</h1>
                <p className="mc-page-lead">
                  Track deliveries, view past orders and access receipts.
                </p>
              </div>
            </div>

            {isLoading ? (
              <div className="mc-loading-state" role="status">
                <div className="mc-loading-state__spinner" />
                <p>Loading your orders...</p>
              </div>
            ) : error ? (
              <div className="mc-error-banner" role="alert">
                <AlertCircle size={20} />
                <span>{error}</span>
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => setReloadToken((token) => token + 1)}
                >
                  Retry
                </Button>
              </div>
            ) : orders.length === 0 ? (
              <div className="mc-empty-state">
                <Package size={48} className="mc-empty-state__icon" />
                <h2 className="mc-empty-state__title">No orders placed yet</h2>
                <p className="mc-empty-state__text">
                  When you order medicines and wellness essentials, they will show up here.
                </p>
                <ButtonLink href={buildCatalogHash({})}>Browse catalog</ButtonLink>
              </div>
            ) : (
              <div className="mc-orders-list">
                {orders.map((order) => {
                  const isDelivered = order.status === 'delivered';
                  const isCancelled = order.status === 'cancelled';
                  const badgeTone = isDelivered
                    ? 'primary'
                    : isCancelled
                      ? 'danger'
                      : 'neutral';

                  return (
                    <article key={order.orderNumber} className="mc-order-card">
                      <div className="mc-order-card__header">
                        <div>
                          <span className="mc-order-card__number">{order.orderNumber}</span>
                          <span className="mc-order-card__date">
                            Placed on {formatDate(order.createdAt)}
                          </span>
                        </div>
                        <Badge tone={badgeTone}>
                          {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </Badge>
                      </div>

                      <div className="mc-order-card__body">
                        <div className="mc-order-card__items">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="mc-order-card__item-line">
                              <span className="mc-order-card__item-name">
                                {item.name} × {item.quantity}
                              </span>
                              <span className="mc-order-card__item-price">
                                {formatCurrency(item.lineTotal)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="mc-order-card__meta">
                          <div className="mc-order-card__total">
                            <span>Total</span>
                            <strong>{formatCurrency(order.total)}</strong>
                          </div>
                          <span className="mc-order-card__payment">
                            {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
                          </span>
                        </div>
                      </div>

                      <div className="mc-order-card__actions">
                        <ButtonLink
                          variant="ghost"
                          size="sm"
                          href={buildOrderDetailHash(order.orderNumber)}
                          iconRight={<ChevronRight size={14} />}
                        >
                          View order & tracking
                        </ButtonLink>
                        <ButtonLink
                          variant="ghost"
                          size="sm"
                          href={buildInvoiceUrl(order.orderNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                          iconLeft={<FileText size={14} />}
                        >
                          Invoice
                        </ButtonLink>
                        {!isCancelled ? <ReorderButton items={order.items} /> : null}
                      </div>
                    </article>
                  );
                })}

                {pagination && pagination.totalPages > 1 ? (
                  <div className="mc-pagination">
                    <Button
                      variant="soft"
                      size="sm"
                      disabled={!pagination.hasPrevPage}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <span className="mc-pagination__info">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Button
                      variant="soft"
                      size="sm"
                      disabled={!pagination.hasNextPage}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </Container>
        </Section>
      </main>
      <Footer />
    </>
  );
}
