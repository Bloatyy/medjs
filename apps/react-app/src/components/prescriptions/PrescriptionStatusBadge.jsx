import { PRESCRIPTION_STATUSES } from '@medicare/shared';
import { CheckCircle2, Clock3, XCircle } from 'lucide-react';

import { Badge } from '../ui/Badge';

/** The icon that belongs to a status. */
function statusIcon(status) {
  if (status === PRESCRIPTION_STATUSES.APPROVED) {
    return <CheckCircle2 size={14} />;
  }

  if (status === PRESCRIPTION_STATUSES.REJECTED) {
    return <XCircle size={14} />;
  }

  return <Clock3 size={14} />;
}

/** The colour that belongs to a status. */
function statusTone(status) {
  if (status === PRESCRIPTION_STATUSES.APPROVED) {
    return 'primary';
  }

  if (status === PRESCRIPTION_STATUSES.REJECTED) {
    return 'danger';
  }

  return 'accent';
}

/** Human readable label of a status. */
function statusLabel(status) {
  if (status === PRESCRIPTION_STATUSES.PENDING) {
    return 'Awaiting review';
  }

  if (status === PRESCRIPTION_STATUSES.APPROVED) {
    return 'Approved';
  }

  return 'Rejected';
}

/**
 * The status of a prescription as a labelled badge.
 *
 * The label is always written out, so the status never depends on a colour
 * alone.
 */
export function PrescriptionStatusBadge({ status }) {
  return (
    <Badge tone={statusTone(status)} icon={statusIcon(status)}>
      {statusLabel(status)}
    </Badge>
  );
}
