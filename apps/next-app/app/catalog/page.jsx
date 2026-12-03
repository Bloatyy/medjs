

import { parseCatalogQuery } from '@medicare/shared';

import { CatalogBrowser } from '../../components/CatalogBrowser';
import { SiteHeader } from '../../components/SiteHeader';
import { listMedicineCategories, listMedicines } from '../../lib/api';

export const metadata = {
  title: 'Medicine catalogue | MediCare+',
  description:
    'Browse the MediCare+ medicine catalogue: search by name, filter by category and availability, and sort by price.',
};

/** The catalogue always reflects the current data, so it is never cached. */
export const dynamic = 'force-dynamic';

export default async function CatalogPage({ searchParams }) {
  const params = await searchParams;
  const query = parseCatalogQuery(params);

  let payload = null;
  let categories = [];
  let error = null;

  try {
    const [catalogue, categoryList] = await Promise.all([
      listMedicines(query),
      listMedicineCategories(),
    ]);

    payload = catalogue;
    categories = categoryList.categories;
  } catch (cause) {
    error =
      cause instanceof Error
        ? cause.message
        : 'The MediCare+ API could not be reached. Make sure the backend is running.';
  }

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <section className="mc-catalog-hero" aria-labelledby="catalog-heading">
          <div className="mc-container">
            <span className="mc-eyebrow">Medicine catalogue</span>
            <h1 className="mc-catalog-hero__title" id="catalog-heading">
              Every medicine, clearly listed
            </h1>
            <p className="mc-catalog-hero__subtitle">
              Search by name, narrow the catalogue down by category and availability, and sort by
              price. Prescription requirements are always shown on the product.
            </p>
          </div>
        </section>

        <section className="mc-section mc-section--subtle">
          <div className="mc-container">
            <h2 className="mc-visually-hidden">Catalogue results</h2>
            <CatalogBrowser query={query} categories={categories} payload={payload} error={error} />
          </div>
        </section>
      </main>
    </>
  );
}
