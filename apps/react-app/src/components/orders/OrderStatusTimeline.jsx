import { CheckCircle2, Clock, XCircle } from 'lucide-react';

import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '@medicare/shared';

const NORMAL_STEPS = [
  { key: ORDER_STATUSES.PLACED, label: 'Placed' },
  { key: ORDER_STATUSES.CONFIRMED, label: 'Confirmed' },
  { key: ORDER_STATUSES.PROCESSING, label: 'Processing' },
  { key: ORDER_STATUSES.READY_FOR_DISPATCH, label: 'Dispatched' },
  { key: ORDER_STATUSES.OUT_FOR_DELIVERY, label: 'Out for delivery' },
  { key: ORDER_STATUSES.DELIVERED, label: 'Delivered' },
];

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function OrderStatusTimeline({ currentStatus, statusHistory }) {
  const isCancelled = currentStatus === ORDER_STATUSES.CANCELLED;

  // Map recorded history by status for quick lookup of timestamps
  const historyMap = new Map();
  for (const entry of statusHistory) {
    historyMap.set(entry.status, entry);
  }

  // Find the index of the furthest progressed step in NORMAL_STEPS
  const currentStepIdx = NORMAL_STEPS.findIndex((s) => s.key === currentStatus);

  return (
    <div className="mc-order-timeline">
      <h3 className="mc-order-timeline__title">Delivery Status Timeline</h3>
      <p className="mc-order-timeline__caption">
        Status transitions recorded live by MediCare+ operations.
      </p>

      {isCancelled ? (
        <div className="mc-order-timeline__cancelled" role="alert">
          <XCircle size={24} className="mc-order-timeline__cancelled-icon" />
          <div>
            <strong>Order Cancelled</strong>
            {historyMap.get(ORDER_STATUSES.CANCELLED)?.changedAt ? (
              <span className="mc-order-timeline__cancelled-time">
                {' '}
                on {formatDate(historyMap.get(ORDER_STATUSES.CANCELLED).changedAt)}
              </span>
            ) : null}
            {historyMap.get(ORDER_STATUSES.CANCELLED)?.note ? (
              <p className="mc-order-timeline__cancelled-note">
                Reason: {historyMap.get(ORDER_STATUSES.CANCELLED).note}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="mc-order-timeline__steps">
          {NORMAL_STEPS.map((step, idx) => {
            const hasPassed =
              currentStepIdx >= idx ||
              (step.key === ORDER_STATUSES.READY_FOR_DISPATCH &&
                currentStatus === ORDER_STATUSES.SHIPPED);
            const isCurrent = currentStepIdx === idx;
            const record = historyMap.get(step.key);

            return (
              <div
                key={step.key}
                className={`mc-order-timeline__step ${hasPassed ? 'mc-order-timeline__step--completed' : ''} ${isCurrent ? 'mc-order-timeline__step--active' : ''}`}
              >
                <div className="mc-order-timeline__indicator">
                  {hasPassed ? <CheckCircle2 size={18} /> : <Clock size={16} />}
                </div>
                <div className="mc-order-timeline__content">
                  <span className="mc-order-timeline__label">{step.label}</span>
                  {record ? (
                    <time className="mc-order-timeline__time">{formatDate(record.changedAt)}</time>
                  ) : (
                    <span className="mc-order-timeline__pending">Pending</span>
                  )}
                  {record?.note ? (
                    <span className="mc-order-timeline__note">{record.note}</span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {statusHistory.length > 0 ? (
        <div className="mc-order-timeline__history-list">
          <h4 className="mc-order-timeline__history-title">Activity Log</h4>
          <ul className="mc-order-timeline__log">
            {statusHistory
              .slice()
              .reverse()
              .map((entry, i) => (
                <li key={i} className="mc-order-timeline__log-item">
                  <span className="mc-order-timeline__log-status">
                    {ORDER_STATUS_LABELS[entry.status] ?? entry.status}
                  </span>
                  <span className="mc-order-timeline__log-meta">
                    {formatDate(entry.changedAt)}
                    {entry.changedByName ? ` · by ${entry.changedByName}` : ''}
                  </span>
                  {entry.note ? <p className="mc-order-timeline__log-note">{entry.note}</p> : null}
                </li>
              ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
