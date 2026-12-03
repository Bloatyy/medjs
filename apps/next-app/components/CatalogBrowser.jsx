'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  CATALOG_AVAILABILITY,
  CATALOG_AVAILABILITY_VALUES,
  CATALOG_PAGINATION,
  CATALOG_SORT_LABELS,
  CATALOG_SORT_VALUES,
  catalogQueryToParams,
  hasActiveCatalogFilters,
} from '@medicare/shared';

import { MedicineCard } from './MedicineCard';

/** How long the customer has to stop typing before a search is sent. */
const SEARCH_DEBOUNCE_MS = 350;

/**
 * The interactive part of the catalogue.
 *
 * The results are rendered on the server; this component only owns the
 * filter controls and pushes the new filters into the URL, which keeps the
 * catalogue shareable and lets the browser back button work.
 */
export function CatalogBrowser({ query, categories, payload, error }) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState(query.search);

  const queryRef = useRef(query);
  queryRef.current = query;

  const push = useCallback(
    (next) => {
      const merged = { ...queryRef.current, ...next };
      const params = new URLSearchParams(catalogQueryToParams(merged));
      const search = params.toString();

      router.push('/catalog' + (search ? '?' + search : ''));
    },
    [router],
  );

  const commitSearch = useCallback(
    (value) => {
      if (value === queryRef.current.search) {
        return;
      }

      push({ search: value, page: CATALOG_PAGINATION.DEFAULT_PAGE });
    },
    [push],
  );

  // The search term is only sent once the customer stops typing.
  useEffect(() => {
    const timer = window.setTimeout(() => commitSearch(searchValue), SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchValue, commitSearch]);

  // Keep the input aligned with the URL when the route changes elsewhere.
  useEffect(() => {
    setSearchValue((current) => (current === query.search ? current : query.search));
  }, [query.search]);

  const hasActiveFilters = hasActiveCatalogFilters(query);
  const medicines = payload?.medicines ?? [];

  return (
    <div className="mc-catalog-layout">
      <aside className="mc-catalog-panel" aria-label="Catalogue filters">
        <div className="mc-catalog-filters">
          <div className="mc-catalog-filter-field">
            <label className="mc-catalog-filter-label" htmlFor="mc-next-catalog-search">
              Search medicines
            </label>
            <div className="mc-field">
              <input
                id="mc-next-catalog-search"
                className="mc-field__input"
                type="search"
                name="search"
                autoComplete="off"
                placeholder="Name or brand"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
              />
            </div>
          </div>

          <div className="mc-catalog-filter-field">
            <label className="mc-catalog-filter-label" htmlFor="mc-next-catalog-category">
              Category
            </label>
            <select
              id="mc-next-catalog-category"
              className="mc-select"
              value={query.category ?? ''}
              onChange={(event) => {
                const value = event.target.value;

                push({
                  category: value === '' ? null : (value),
                  page: CATALOG_PAGINATION.DEFAULT_PAGE,
                });
              }}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.label} ({category.count})
                </option>
              ))}
            </select>
          </div>

          <div className="mc-catalog-filter-field">
            <label className="mc-catalog-filter-label" htmlFor="mc-next-catalog-availability">
              Availability
            </label>
            <select
              id="mc-next-catalog-availability"
              className="mc-select"
              value={query.availability}
              onChange={(event) =>
                push({
                  availability: event.target.value,
                  page: CATALOG_PAGINATION.DEFAULT_PAGE,
                })
              }
            >
              {CATALOG_AVAILABILITY_VALUES.map((value) => (
                <option key={value} value={value}>
                  {value === CATALOG_AVAILABILITY.ALL ? 'All medicines' : 'In stock only'}
                </option>
              ))}
            </select>
          </div>

          <div className="mc-catalog-filter-field">
            <label className="mc-catalog-filter-label" htmlFor="mc-next-catalog-sort">
              Sort by
            </label>
            <select
              id="mc-next-catalog-sort"
              className="mc-select"
              value={query.sort}
              onChange={(event) =>
                push({
                  sort: event.target.value,
                  page: CATALOG_PAGINATION.DEFAULT_PAGE,
                })
              }
            >
              {CATALOG_SORT_VALUES.map((value) => (
                <option key={value} value={value}>
                  {CATALOG_SORT_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters ? (
            <a className="mc-btn mc-btn--ghost mc-btn--sm mc-btn--block" href="/catalog">
              Clear filters
            </a>
          ) : null}
        </div>
      </aside>

      <div className="mc-catalog-results">
        <div className="mc-catalog-toolbar">
          <p className="mc-catalog-toolbar__count" role="status">
            {payload
              ? payload.pagination.totalItems === 1
                ? '1 medicine found'
                : payload.pagination.totalItems + ' medicines found'
              : 'No medicines found'}
          </p>
        </div>

        {error ? (
          <div className="mc-state mc-state--error" role="alert">
            <h2 className="mc-state__title">The catalogue could not be loaded</h2>
            <p className="mc-state__description">{error}</p>
          </div>
        ) : null}

        {!error && medicines.length === 0 ? (
          <div className="mc-state" role="status">
            <h2 className="mc-state__title">No medicines match your search</h2>
            <p className="mc-state__description">
              Try a different name, widen the category filter or clear the filters to browse the
              whole catalogue.
            </p>
            <a className="mc-btn mc-btn--soft mc-btn--sm" href="/catalog">
              Clear filters
            </a>
          </div>
        ) : null}

        {!error && medicines.length > 0 ? (
          <>
            <div className="mc-catalog-grid">
              {medicines.map((medicine) => (
                <MedicineCard key={medicine.id} medicine={medicine} />
              ))}
            </div>

            {payload && payload.pagination.totalPages > 1 ? (
              <nav className="mc-pagination" aria-label="Catalogue pages">
                {payload.pagination.hasPreviousPage ? (
                  <a
                    className="mc-btn mc-btn--secondary mc-btn--sm"
                    href={'/catalog?' + buildPageSearch(query, payload.pagination.page - 1)}
                  >
                    Previous
                  </a>
                ) : null}

                <ul className="mc-pagination__pages">
                  {Array.from({ length: payload.pagination.totalPages }, (_value, index) => index + 1)
                    .filter(
                      (page) =>
                        page === 1 ||
                        page === payload.pagination.totalPages ||
                        Math.abs(page - payload.pagination.page) <= 1,
                    )
                    .map((page) => (
                      <li key={page}>
                        <a
                          className={
                            'mc-pagination__page' +
                            (page === payload.pagination.page ? ' mc-pagination__page--current' : '')
                          }
                          href={'/catalog?' + buildPageSearch(query, page)}
                          aria-current={page === payload.pagination.page ? 'page' : undefined}
                        >
                          {page}
                        </a>
                      </li>
                    ))}
                </ul>

                {payload.pagination.hasNextPage ? (
                  <a
                    className="mc-btn mc-btn--secondary mc-btn--sm"
                    href={'/catalog?' + buildPageSearch(query, payload.pagination.page + 1)}
                  >
                    Next
                  </a>
                ) : null}
              </nav>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Builds the catalogue URL of a single page. */
function buildPageSearch(query, page) {
  const params = new URLSearchParams(catalogQueryToParams({ ...query, page }));

  return params.toString();
}

