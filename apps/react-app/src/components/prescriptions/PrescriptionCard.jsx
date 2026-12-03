import { formatFileSize } from '@medicare/shared';
import { CalendarDays, FileText } from 'lucide-react';

import { PrescriptionStatusBadge } from './PrescriptionStatusBadge';
import { ButtonLink } from '../ui/Button';

/** Formats a date the way the rest of the storefront does. */
function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * One prescription of the history list.
 */
export function PrescriptionCard({ prescription, detailHash }) {
  return (
    <article className="mc-prescription-card">
      <div className="mc-prescription-card__icon" aria-hidden="true">
        <FileText size={20} />
      </div>

      <div className="mc-prescription-card__body">
        <div className="mc-prescription-card__head">
          <h3 className="mc-prescription-card__title">{prescription.originalFileName}</h3>
          <PrescriptionStatusBadge status={prescription.status} />
        </div>

        <p className="mc-prescription-card__meta">
          <span>
            <CalendarDays size={14} aria-hidden="true" /> Uploaded{' '}
            {formatDate(prescription.createdAt)}
          </span>
          <span>{formatFileSize(prescription.fileSize)}</span>
        </p>

        {prescription.status === 'rejected' && prescription.rejectionReason ? (
          <p className="mc-prescription-card__reason">
            <strong>Reason:</strong> {prescription.rejectionReason}
          </p>
        ) : null}

        {prescription.replacesPrescriptionId ? (
          <p className="mc-prescription-card__note">Replaces an earlier prescription.</p>
        ) : null}
      </div>

      <div className="mc-prescription-card__actions">
        <ButtonLink variant="secondary" size="sm" href={detailHash}>
          View details
        </ButtonLink>
      </div>
    </article>
  );
}
