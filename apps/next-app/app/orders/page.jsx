
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Package, ChevronRight, FileText } from 'lucide-react';

import { formatCurrency, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '@medicare/shared';

import { ReorderButton } from '../../components/orders/ReorderButton';
import { SiteHeader } from '../../components/SiteHeader';
import { buildInvoiceUrl } from '../../lib/ordersClient';
import { getServerOrders } from '../../lib/orders';
import { getServerUser } from '../../lib/session';

export const metadata = {
  title: 'My Orders | MediCare+',
  description: 'View your order history and track deliveries.',
};

export const dynamic = 'force-dynamic';

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export default async function OrdersPage({ searchParams }) {
  const user = await getServerUser();
  if (!user) {
    redirect('/login?next=/orders');
  }

  const { page: pageStr } = await searchParams;
  const page = pageStr ? parseInt(pageStr, 10) || 1 : 1;

  const data = await getServerOrders(page, 10);
  const orders = data?.orders ?? [];
  const pagination = data?.pagination;

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <section className="mc-section mc-section--subtle">
          <div className="mc-container">
            <div className="mc-orders-header">
              <h1 className="mc-page-title">My Orders</h1>
              <p className="mc-page-lead">
                Track deliveries, view past orders and access receipts.
              </p>
            </div>

            {orders.length === 0 ? (
              <div className="mc-empty-state">
                <Package size={48} className="mc-empty-state__icon" />
                <h2 className="mc-empty-state__title">No orders placed yet</h2>
                <p className="mc-empty-state__text">
                  When you order medicines and wellness essentials, they will show up here.
                </p>
                <Link href="/catalog" className="mc-btn mc-btn--primary">
                  Browse catalog
                </Link>
              </div>
            ) : (
              <div className="mc-orders-list">
                {orders.map((order) => {
                  const isDelivered = order.status === 'delivered';
                  const isCancelled = order.status === 'cancelled';
                  const badgeTone = isDelivered
                    ? 'mc-badge'
                    : isCancelled
                      ? 'mc-badge mc-badge--danger'
                      : 'mc-badge mc-badge--neutral';

                  return (
                    <article key={order.orderNumber} className="mc-order-card">
                      <div className="mc-order-card__header">
                        <div>
                          <span className="mc-order-card__number">{order.orderNumber}</span>
                          <span className="mc-order-card__date">
                            Placed on {formatDate(order.createdAt)}
                          </span>
                        </div>
                        <span className={badgeTone}>
                          {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </span>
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
                        <Link
                          href={`/orders/${encodeURIComponent(order.orderNumber)}`}
                          className="mc-btn mc-btn--ghost mc-btn--sm"
                        >
                          View order & tracking
                          <ChevronRight size={14} style={{ marginLeft: 4 }} />
                        </Link>
                        <a
                          className="mc-btn mc-btn--ghost mc-btn--sm"
                          href={buildInvoiceUrl(order.orderNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span className="mc-btn__icon" aria-hidden="true">
                            <FileText size={14} />
                          </span>
                          <span className="mc-btn__label">Invoice</span>
                        </a>
                        {!isCancelled ? <ReorderButton items={order.items} /> : null}
                      </div>
                    </article>
                  );
                })}

                {pagination && pagination.totalPages > 1 ? (
                  <div className="mc-pagination">
                    {pagination.hasPrevPage ? (
                      <Link
                        href={`/orders?page=${pagination.page - 1}`}
                        className="mc-btn mc-btn--soft mc-btn--sm"
                      >
                        Previous
                      </Link>
                    ) : null}
                    <span className="mc-pagination__info">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    {pagination.hasNextPage ? (
                      <Link
                        href={`/orders?page=${pagination.page + 1}`}
                        className="mc-btn mc-btn--soft mc-btn--sm"
                      >
                        Next
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
