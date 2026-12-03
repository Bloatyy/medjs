import { useCallback, useEffect, useRef, useState } from 'react';

import { CATALOG_PAGINATION, hasActiveCatalogFilters } from '@medicare/shared';

import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogSkeleton,
} from '../components/catalog/CatalogStates';
import { CatalogFilters } from '../components/catalog/CatalogFilters';
import { CatalogPagination } from '../components/catalog/CatalogPagination';
import { CatalogToolbar } from '../components/catalog/CatalogToolbar';
import { MedicineCard } from '../components/catalog/MedicineCard';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { useCatalog, useCatalogCategories } from '../hooks/useCatalog';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { navigate } from '../router/navigate';
import { buildCatalogHash } from '../router/routes';
import { useHashRoute } from '../router/useHashRoute';

/** How long the customer has to stop typing before a search is sent. */
const SEARCH_DEBOUNCE_MS = 350;

export function CatalogPage() {
  const route = useHashRoute();
  const query = route.query;

  const [searchValue, setSearchValue] = useState(query.search);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The medicine cards use the scroll-reveal animation and start hidden, so
  // the page has to run the reveal observer for them to appear.
  const mainRef = useRef(null);
  useScrollReveal(mainRef);

  const { status, data, error, retry } = useCatalog(query);
  const { data: categories } = useCatalogCategories();

  // The newest query is kept in a ref so the debounced search always applies
  // it on top of the current filters instead of a stale copy.
  const queryRef = useRef(query);
  queryRef.current = query;

  const applyQuery = useCallback((next) => {
    navigate(buildCatalogHash({ ...queryRef.current, ...next }), { replace: true });
  }, []);

  const commitSearch = useCallback((value) => {
    const current = queryRef.current;

    if (value === current.search) {
      return;
    }

    navigate(buildCatalogHash({ ...current, search: value, page: 1 }), { replace: true });
  }, []);

  // The search term is only sent once the customer stops typing.
  useEffect(() => {
    const timer = window.setTimeout(() => commitSearch(searchValue), SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchValue, commitSearch]);

  // Keep the input aligned with the URL when the route changes elsewhere,
  // for example when the browser back button is used.
  useEffect(() => {
    setSearchValue((current) => (current === query.search ? current : query.search));
  }, [query.search]);

  const handleCategoryChange = useCallback(
    (value) => applyQuery({ category: value, page: 1 }),
    [applyQuery],
  );

  const handleAvailabilityChange = useCallback(
    (value) => applyQuery({ availability: value, page: 1 }),
    [applyQuery],
  );

  const handleSortChange = useCallback(
    (value) => applyQuery({ sort: value, page: 1 }),
    [applyQuery],
  );

  const handleClear = useCallback(() => {
    setSearchValue('');
    navigate(buildCatalogHash({ page: CATALOG_PAGINATION.DEFAULT_PAGE }), { replace: true });
  }, []);

  const handlePageChange = useCallback((page) => {
    navigate(buildCatalogHash({ ...queryRef.current, page }), { replace: false });
    // A new page of results starts at the top of the page, like a new page.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  const hasActiveFilters = hasActiveCatalogFilters(query);
  const medicines = data?.medicines ?? [];
  const isRefreshing = status === 'loading' && data !== null;

  return (
    <>
      <Header />

      <main id="main-content" ref={mainRef}>
        <section className="mc-catalog-hero" aria-labelledby="catalog-heading">
          <Container>
            <span className="mc-eyebrow">Medicine catalogue</span>
            <h1 className="mc-catalog-hero__title" id="catalog-heading">
              Every medicine, clearly listed
            </h1>
            <p className="mc-catalog-hero__subtitle">
              Search by name, narrow the catalogue down by category and availability, and sort by
              price. Prescription requirements are always shown on the product.
            </p>
          </Container>
        </section>

        <Section tone="subtle" labelledBy="catalog-results-heading">
          <Container>
            <h2 className="mc-visually-hidden" id="catalog-results-heading">
              Catalogue results
            </h2>

            <div className="mc-catalog-layout">
              <aside
                id="mc-catalog-filter-panel"
                className={'mc-catalog-panel' + (filtersOpen ? ' mc-catalog-panel--open' : '')}
                aria-label="Catalogue filters"
              >
                <CatalogFilters
                  query={query}
                  categories={categories?.categories ?? []}
                  searchValue={searchValue}
                  hasActiveFilters={hasActiveFilters}
                  onSearchChange={setSearchValue}
                  onCategoryChange={handleCategoryChange}
                  onAvailabilityChange={handleAvailabilityChange}
                  onSortChange={handleSortChange}
                  onClear={handleClear}
                />
              </aside>

              <div className="mc-catalog-results">
                <CatalogToolbar
                  totalItems={data?.pagination.totalItems ?? 0}
                  query={query}
                  hasActiveFilters={hasActiveFilters}
                  filtersOpen={filtersOpen}
                  onToggleFilters={() => setFiltersOpen((open) => !open)}
                  onRemoveSearch={() => {
                    setSearchValue('');
                    applyQuery({ search: '', page: 1 });
                  }}
                  onRemoveCategory={() => handleCategoryChange(null)}
                  onRemoveAvailability={() => handleAvailabilityChange('all')}
                  onResetSort={() => handleSortChange('name-asc')}
                  onClearAll={handleClear}
                />

                {isRefreshing ? (
                  <p className="mc-catalog-status" role="status">
                    Updating results...
                  </p>
                ) : null}

                {status === 'loading' && !data ? (
                  <>
                    <p className="mc-visually-hidden" role="status">
                      Loading the medicine catalogue…
                    </p>
                    <CatalogSkeleton />
                  </>
                ) : null}

                {status === 'error' ? (
                  <CatalogErrorState message={error ?? 'Unknown error'} onRetry={retry} />
                ) : null}

                {status !== 'error' && data ? (
                  medicines.length === 0 ? (
                    <CatalogEmptyState onClear={handleClear} />
                  ) : (
                    <>
                      <div className="mc-catalog-grid">
                        {medicines.map((medicine, index) => (
                          <MedicineCard key={medicine.id} medicine={medicine} index={index} />
                        ))}
                      </div>

                      <CatalogPagination
                        page={data.pagination.page}
                        totalPages={data.pagination.totalPages}
                        onPageChange={handlePageChange}
                      />
                    </>
                  )
                ) : null}
              </div>
            </div>
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
