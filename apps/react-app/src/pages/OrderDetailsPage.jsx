import { useEffect, useState } from 'react';
import { ArrowLeft, AlertCircle, FileText } from 'lucide-react';

import {
  CUSTOMER_CANCELLABLE_STATUSES,
  formatCurrency,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@medicare/shared';

import { useAuth } from '../auth/authContext';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { OrderStatusTimeline } from '../components/orders/OrderStatusTimeline';
import { ReorderButton } from '../components/orders/ReorderButton';
import { buildOrdersHash } from '../router/routes';
import { buildInvoiceUrl, cancelCustomerOrder, getCustomerOrderDetail } from '../services/orders';

export function OrderDetailsPage({ orderNumber }) {
  const { status: authStatus } = useAuth();
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    if (!orderNumber || authStatus !== 'authenticated') {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    getCustomerOrderDetail(orderNumber, controller.signal)
      .then((data) => {
        setOrder(data);
        setIsLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Order could not be loaded.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [orderNumber, authStatus]);

  const handleCancel = async () => {
    if (!order) return;
    setIsCancelling(true);
    setActionError(null);

    try {
      const updated = await cancelCustomerOrder(order.orderNumber, cancelReason || undefined);
      setOrder(updated);
      setShowCancelModal(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not cancel order.');
    } finally {
      setIsCancelling(false);
    }
  };

  if (!orderNumber) {
    return (
      <>
        <Header />
        <main id="main-content">
          <Section tone="subtle">
            <Container narrow>
              <div className="mc-empty-state">
                <AlertCircle size={48} className="mc-empty-state__icon" />
                <h2 className="mc-empty-state__title">Order identifier missing</h2>
                <ButtonLink href={buildOrdersHash()}>Back to my orders</ButtonLink>
              </div>
            </Container>
          </Section>
        </main>
        <Footer />
      </>
    );
  }

  const isCancellable = order && CUSTOMER_CANCELLABLE_STATUSES.includes(order.status);
  const isDelivered = order?.status === 'delivered';
  const isCancelled = order?.status === 'cancelled';
  const badgeTone = isDelivered
    ? 'primary'
    : isCancelled
      ? 'danger'
      : 'neutral';

  return (
    <>
      <Header />
      <main id="main-content">
        <Section tone="subtle">
          <Container>
            <div className="mc-back-link-wrapper">
              <ButtonLink
                variant="ghost"
                size="sm"
                href={buildOrdersHash()}
                iconLeft={<ArrowLeft size={14} />}
              >
                Back to orders
              </ButtonLink>
            </div>

            {isLoading ? (
              <div className="mc-loading-state" role="status">
                <div className="mc-loading-state__spinner" />
                <p>Loading order details...</p>
              </div>
            ) : error || !order ? (
              <div className="mc-error-banner" role="alert">
                <AlertCircle size={20} />
                <span>{error ?? 'Order not found.'}</span>
                <ButtonLink href={buildOrdersHash()} variant="soft" size="sm">
                  Return to orders
                </ButtonLink>
              </div>
            ) : (
              <div className="mc-order-detail-layout">
                <div className="mc-order-detail-main">
                  <div className="mc-order-detail-card">
                    <div className="mc-order-detail-card__header">
                      <div>
                        <span className="mc-order-card__number">{order.orderNumber}</span>
                        <p className="mc-order-card__date">
                          Placed on{' '}
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <Badge tone={badgeTone}>
                        {ORDER_STATUS_LABELS[order.status] ?? order.status}
                      </Badge>
                    </div>

                    <div className="mc-order-items-list">
                      <h3>Items in this Order</h3>
                      {order.items.map((item, idx) => (
                        <div key={idx} className="mc-order-item-row">
                          <div>
                            <strong>{item.name}</strong>
                            <div className="mc-order-item-meta">
                              <span>Brand: {item.brand}</span>
                              {item.requiresPrescription ? (
                                <span className="mc-order-item-rx">Prescription Verified</span>
                              ) : null}
                            </div>
                          </div>
                          <div className="mc-order-item-pricing">
                            <span>
                              {formatCurrency(item.price)} × {item.quantity}
                            </span>
                            <strong>{formatCurrency(item.lineTotal)}</strong>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mc-order-summary-box">
                      <div className="mc-order-summary-line">
                        <span>Subtotal</span>
                        <span>{formatCurrency(order.subtotal)}</span>
                      </div>
                      <div className="mc-order-summary-line">
                        <span>Shipping</span>
                        <span>{order.shipping > 0 ? formatCurrency(order.shipping) : 'FREE'}</span>
                      </div>
                      <div className="mc-order-summary-line mc-order-summary-line--total">
                        <strong>Total</strong>
                        <strong>{formatCurrency(order.total)}</strong>
                      </div>
                    </div>

                    <div className="mc-order-detail-actions">
                      <ButtonLink
                        variant="secondary"
                        href={buildInvoiceUrl(order.orderNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        iconLeft={<FileText size={16} />}
                      >
                        View / Print Invoice
                      </ButtonLink>

                      {order.status !== 'cancelled' ? (
                        <ReorderButton items={order.items} variant="soft" size="md" />
                      ) : null}

                      {isCancellable ? (
                        <Button variant="secondary" onClick={() => setShowCancelModal(true)}>
                          Cancel order
                        </Button>
                      ) : null}
                    </div>

                    {actionError ? (
                      <div className="mc-error-banner" role="alert" style={{ marginTop: '16px' }}>
                        <AlertCircle size={18} />
                        <span>{actionError}</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Delivery Timeline Component */}
                  <OrderStatusTimeline
                    currentStatus={order.status}
                    statusHistory={order.statusHistory}
                  />
                </div>

                <div className="mc-order-detail-aside">
                  <div className="mc-info-card">
                    <h3>Delivery Address</h3>
                    <address className="mc-order-address">
                      <strong>{order.deliveryAddress.fullName}</strong>
                      <br />
                      {order.deliveryAddress.line1}
                      {order.deliveryAddress.line2 ? (
                        <>
                          <br />
                          {order.deliveryAddress.line2}
                        </>
                      ) : null}
                      <br />
                      {order.deliveryAddress.city}, {order.deliveryAddress.state} -{' '}
                      {order.deliveryAddress.postalCode}
                      <br />
                      {order.deliveryAddress.country}
                      <br />
                      Phone: {order.deliveryAddress.phone}
                    </address>
                  </div>

                  <div className="mc-info-card">
                    <h3>Payment Information</h3>
                    <p>
                      <strong>Method:</strong>{' '}
                      {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
                    </p>
                    <p>
                      <strong>Status:</strong>{' '}
                      {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Cancellation confirmation modal */}
            {showCancelModal ? (
              <div className="mc-modal-backdrop" role="dialog" aria-modal="true">
                <div className="mc-modal">
                  <h3>Cancel Order</h3>
                  <p>
                    Are you sure you want to cancel order <strong>{order?.orderNumber}</strong>?
                    Reserved items will be safely returned to pharmacy inventory.
                  </p>

                  <div className="mc-form-field" style={{ marginTop: '16px' }}>
                    <label htmlFor="cancel-reason">Reason for cancellation (optional):</label>
                    <textarea
                      id="cancel-reason"
                      className="mc-input"
                      rows={3}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="e.g. Placed duplicate order, changed mind..."
                    />
                  </div>

                  <div className="mc-modal-actions">
                    <Button
                      variant="ghost"
                      onClick={() => setShowCancelModal(false)}
                      disabled={isCancelling}
                    >
                      Keep order
                    </Button>
                    <Button variant="secondary" onClick={handleCancel} disabled={isCancelling}>
                      {isCancelling ? 'Cancelling...' : 'Confirm cancellation'}
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </Container>
        </Section>
      </main>
      <Footer />
    </>
  );
}
