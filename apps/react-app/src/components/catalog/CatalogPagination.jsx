import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '../ui/Button';

/** Builds the list of page buttons, using gaps for skipped ranges. */
function buildPageList(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_value, index) => index + 1);
  }

  const pages = [1];

  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) {
    pages.push('gap');
  }

  for (let index = start; index <= end; index += 1) {
    pages.push(index);
  }

  if (end < totalPages - 1) {
    pages.push('gap');
  }

  pages.push(totalPages);

  return pages;
}

/** Page navigation for the catalogue. */
export function CatalogPagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPageList(page, totalPages);

  return (
    <nav className="mc-pagination" aria-label="Catalogue pages">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        iconLeft={<ChevronLeft size={16} />}
      >
        Previous
      </Button>

      <ul className="mc-pagination__pages">
        {pages.map((entry, index) =>
          entry === 'gap' ? (
            <li key={'gap-' + index} className="mc-pagination__gap" aria-hidden="true">
              ...
            </li>
          ) : (
            <li key={entry}>
              <button
                className={
                  'mc-pagination__page' + (entry === page ? ' mc-pagination__page--current' : '')
                }
                type="button"
                onClick={() => onPageChange(entry)}
                aria-current={entry === page ? 'page' : undefined}
                aria-label={'Page ' + entry}
              >
                {entry}
              </button>
            </li>
          ),
        )}
      </ul>

      <Button
        variant="secondary"
        size="sm"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        iconRight={<ChevronRight size={16} />}
      >
        Next
      </Button>
    </nav>
  );
}
