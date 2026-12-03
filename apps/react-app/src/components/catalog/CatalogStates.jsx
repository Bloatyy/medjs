import { CircleAlert, PackageSearch, RefreshCw } from 'lucide-react';

import { Button } from '../ui/Button';

/** Placeholder cards shown while the catalogue loads. */
export function CatalogSkeleton() {
  return (
    <div className="mc-catalog-grid" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <div className="mc-medicine-card mc-medicine-card--skeleton" key={index}>
          <div className="mc-medicine-card__media">
            <div className="mc-skeleton mc-skeleton--visual" />
          </div>
          <div className="mc-medicine-card__body">
            <div className="mc-skeleton mc-skeleton--line" />
            <div className="mc-skeleton mc-skeleton--line mc-skeleton--short" />
            <div className="mc-skeleton mc-skeleton--line mc-skeleton--price" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shown when the catalogue has no matching medicines. */
export function CatalogEmptyState({ onClear }) {
  return (
    <div className="mc-state" role="status">
      <span className="mc-state__icon" aria-hidden="true">
        <PackageSearch size={28} />
      </span>
      <h2 className="mc-state__title">No medicines match your search</h2>
      <p className="mc-state__description">
        Try a different name, widen the category filter or clear the filters to browse the whole
        catalogue.
      </p>
      <button className="mc-btn mc-btn--soft mc-btn--sm" type="button" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}

/** Shown when the catalogue could not be loaded. */
export function CatalogErrorState({ message, onRetry }) {
  return (
    <div className="mc-state mc-state--error" role="alert">
      <span className="mc-state__icon" aria-hidden="true">
        <CircleAlert size={28} />
      </span>
      <h2 className="mc-state__title">The catalogue could not be loaded</h2>
      <p className="mc-state__description">{message}</p>
      <Button variant="primary" size="sm" onClick={onRetry} iconLeft={<RefreshCw size={16} />}>
        Try again
      </Button>
    </div>
  );
}

/** Generic empty state used by the detail page. */
export function DetailState({
  title,
  description,
  action,
}) {
  return (
    <div className="mc-state" role="status">
      <span className="mc-state__icon" aria-hidden="true">
        <PackageSearch size={28} />
      </span>
      <h1 className="mc-state__title">{title}</h1>
      <p className="mc-state__description">{description}</p>
      {action}
    </div>
  );
}
