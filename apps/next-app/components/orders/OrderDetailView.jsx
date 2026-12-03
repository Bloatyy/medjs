'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertCircle, FileText } from 'lucide-react';

import {
  CUSTOMER_CANCELLABLE_STATUSES,
  formatCurrency,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@medicare/shared';

import { OrderStatusTimeline } from './OrderStatusTimeline';
import { ReorderButton } from './ReorderButton';
import { buildInvoiceUrl, cancelOrder } from '../../lib/ordersClient';

export function OrderDetailView({ initialOrder }) {
  const [order, setOrder] = useState(initialOrder);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [actionError, setActionError] = useState(null);

  const handleCancel = async () => {
    setIsCancelling(true);
    setActionError(null);

    try {
      const updated = await cancelOrder(order.orderNumber, cancelReason || undefined);
      setOrder(updated);
      setShowCancelModal(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not cancel order.');
    } finally {
      setIsCancelling(false);
    }
  };

  const isCancellable = CUSTOMER_CANCELLABLE_STATUSES.includes(order.status);
  const isDelivered = order.status === 'delivered';
  const isCancelled = order.status === 'cancelled';
  const badgeTone = isDelivered
    ? 'mc-badge'
    : isCancelled
      ? 'mc-badge mc-badge--danger'
      : 'mc-badge mc-badge--neutral';

  return (
    <div className="mc-order-detail-page">
      <div className="mc-back-link-wrapper" style={{ marginBottom: 16 }}>
        <Link href="/orders" className="mc-btn mc-btn--ghost mc-btn--sm">
          <ArrowLeft size={14} style={{ marginRight: 6 }} />
          Back to orders
        </Link>
      </div>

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
              <span className={badgeTone}>{ORDER_STATUS_LABELS[order.status] ?? order.status}</span>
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
              <a
                className="mc-btn mc-btn--secondary mc-btn--md"
                href={buildInvoiceUrl(order.orderNumber)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="mc-btn__icon" aria-hidden="true">
                  <FileText size={16} />
                </span>
                <span className="mc-btn__label">View / Print Invoice</span>
              </a>

              {!isCancelled ? <ReorderButton items={order.items} size="md" /> : null}

              {isCancellable ? (
                <button
                  type="button"
                  className="mc-btn mc-btn--secondary"
                  onClick={() => setShowCancelModal(true)}
                >
                  Cancel order
                </button>
              ) : null}
            </div>

            {actionError ? (
              <div className="mc-error-banner" role="alert" style={{ marginTop: 16 }}>
                <AlertCircle size={18} />
                <span>{actionError}</span>
              </div>
            ) : null}
          </div>

          <OrderStatusTimeline currentStatus={order.status} statusHistory={order.statusHistory} />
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
            {order.paymentReference ? (
              <p>
                <strong>Reference:</strong> {order.paymentReference}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {showCancelModal ? (
        <div className="mc-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mc-modal">
            <h3>Cancel Order</h3>
            <p>
              Are you sure you want to cancel order <strong>{order.orderNumber}</strong>? Reserved
              items will be safely returned to pharmacy inventory.
            </p>

            <div className="mc-form-field" style={{ marginTop: 16 }}>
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
              <button
                type="button"
                className="mc-btn mc-btn--ghost"
                onClick={() => setShowCancelModal(false)}
                disabled={isCancelling}
              >
                Keep order
              </button>
              <button
                type="button"
                className="mc-btn mc-btn--secondary"
                onClick={handleCancel}
                disabled={isCancelling}
              >
                {isCancelling ? 'Cancelling...' : 'Confirm cancellation'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
