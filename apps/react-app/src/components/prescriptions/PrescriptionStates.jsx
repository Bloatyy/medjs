import { CircleAlert, FileSearch, RefreshCw } from 'lucide-react';

import { Button } from '../ui/Button';

/** Placeholder rows shown while the prescriptions load. */
export function PrescriptionListSkeleton() {
  return (
    <div className="mc-prescription-list" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div className="mc-prescription-card mc-prescription-card--skeleton" key={index}>
          <div className="mc-prescription-card__icon">
            <div className="mc-skeleton mc-skeleton--visual" />
          </div>
          <div className="mc-prescription-card__body">
            <div className="mc-skeleton mc-skeleton--line" />
            <div className="mc-skeleton mc-skeleton--line mc-skeleton--short" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shown when the customer has not uploaded a prescription yet. */
export function PrescriptionEmptyState({ action }) {
  return (
    <div className="mc-state" role="status">
      <span className="mc-state__icon" aria-hidden="true">
        <FileSearch size={28} />
      </span>
      <h2 className="mc-state__title">No prescriptions yet</h2>
      <p className="mc-state__description">
        Upload a prescription to have a pharmacist review it. You will see the outcome here as soon
        as the review is done.
      </p>
      {action}
    </div>
  );
}

/** Shown when the prescriptions could not be loaded. */
export function PrescriptionErrorState({ message, onRetry }) {
  return (
    <div className="mc-state mc-state--error" role="alert">
      <span className="mc-state__icon" aria-hidden="true">
        <CircleAlert size={28} />
      </span>
      <h2 className="mc-state__title">The prescriptions could not be loaded</h2>
      <p className="mc-state__description">{message ?? 'Please try again in a moment.'}</p>
      {onRetry ? (
        <Button variant="primary" size="sm" onClick={onRetry} iconLeft={<RefreshCw size={16} />}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
