import {
  CATALOG_AVAILABILITY,
  CATALOG_SORT_LABELS,
  CATALOG_SORT_OPTIONS,
  MEDICINE_CATEGORY_LABELS,
} from '@medicare/shared';
import { SlidersHorizontal, X } from 'lucide-react';

import { Button } from '../ui/Button';

/**
 * Result summary, active filter chips and the mobile filter toggle.
 */
export function CatalogToolbar({
  totalItems,
  query,
  hasActiveFilters,
  filtersOpen,
  onToggleFilters,
  onRemoveSearch,
  onRemoveCategory,
  onRemoveAvailability,
  onResetSort,
  onClearAll,
}) {
  const chips = [];

  if (query.search) {
    chips.push({ key: 'search', label: 'Search: ' + query.search, onRemove: onRemoveSearch });
  }

  if (query.category) {
    chips.push({
      key: 'category',
      label: MEDICINE_CATEGORY_LABELS[query.category],
      onRemove: onRemoveCategory,
    });
  }

  if (query.availability === CATALOG_AVAILABILITY.IN_STOCK) {
    chips.push({ key: 'availability', label: 'In stock only', onRemove: onRemoveAvailability });
  }

  if (query.sort !== CATALOG_SORT_OPTIONS.NAME_ASC) {
    chips.push({ key: 'sort', label: CATALOG_SORT_LABELS[query.sort], onRemove: onResetSort });
  }

  return (
    <div className="mc-catalog-toolbar">
      <div className="mc-catalog-toolbar__summary">
        <p className="mc-catalog-toolbar__count" role="status">
          {totalItems === 1 ? '1 medicine found' : totalItems + ' medicines found'}
        </p>
        {chips.length > 0 ? (
          <ul className="mc-catalog-chips">
            {chips.map((chip) => (
              <li key={chip.key}>
                <span className="mc-catalog-chip">
                  <span className="mc-catalog-chip__label">{chip.label}</span>
                  <button
                    className="mc-catalog-chip__remove"
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={'Remove filter: ' + chip.label}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mc-catalog-toolbar__actions">
        {hasActiveFilters ? (
          <button className="mc-btn mc-btn--ghost mc-btn--sm" type="button" onClick={onClearAll}>
            Clear all
          </button>
        ) : null}
        <Button
          variant="secondary"
          size="sm"
          className="mc-catalog-toolbar__toggle"
          onClick={onToggleFilters}
          aria-expanded={filtersOpen}
          aria-controls="mc-catalog-filter-panel"
          iconLeft={<SlidersHorizontal size={16} />}
        >
          {filtersOpen ? 'Hide filters' : 'Filters'}
        </Button>
      </div>
    </div>
  );
}
