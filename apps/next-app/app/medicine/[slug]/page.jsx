
import { ArrowLeft, FileText, Info } from 'lucide-react';

import {
  DOSAGE_FORM_LABELS,
  formatCurrency,
  getDiscountPercent,
  MEDICINE_CATEGORY_LABELS,
} from '@medicare/shared';

import { MedicineVisual } from '../../../components/MedicineVisual';
import { SiteHeader } from '../../../components/SiteHeader';
import { AddToCartButton } from '../../../components/cart/AddToCartButton';
import { getMedicineBySlug } from '../../../lib/api';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    const medicine = await getMedicineBySlug(slug);

    return { title: medicine.name + ' | MediCare+' };
  } catch {
    return { title: 'Medicine not found | MediCare+' };
  }
}

function getStockLabel(stock) {
  if (stock <= 0) {
    return 'Out of stock';
  }

  if (stock <= 5) {
    return 'Only ' + stock + ' left';
  }

  return 'In stock';
}

export default async function MedicinePage({ params }) {
  const { slug } = await params;

  let medicine = null;
  let error = null;

  try {
    medicine = await getMedicineBySlug(slug);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'The medicine could not be loaded.';
  }

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <section className="mc-section">
          <div className="mc-container">
            <a className="mc-detail__back" href="/catalog">
              <ArrowLeft size={16} aria-hidden="true" />
              Back to the catalogue
            </a>

            {error ? (
              <div className="mc-state mc-state--error" role="alert">
                <h1 className="mc-state__title">This medicine could not be found</h1>
                <p className="mc-state__description">{error}</p>
                <a className="mc-btn mc-btn--soft mc-btn--sm" href="/catalog">
                  Back to the catalogue
                </a>
              </div>
            ) : null}

            {medicine ? (
              <article className="mc-detail">
                <div className="mc-detail__media">
                  <MedicineVisual
                    dosageForm={medicine.dosageForm}
                    strength={medicine.strength}
                    packSize={medicine.packSize}
                    imageUrl={medicine.imageUrl}
                    name={medicine.name}
                  />
                </div>

                <div className="mc-detail__body">
                  <div className="mc-detail__flags">
                    {medicine.requiresPrescription ? (
                      <span className="mc-badge mc-badge--danger">
                        <FileText size={13} aria-hidden="true" />
                        Prescription required
                      </span>
                    ) : (
                      <span className="mc-badge">No prescription needed</span>
                    )}
                    {medicine.isDemo ? (
                      <span className="mc-badge mc-badge--neutral">Demo data</span>
                    ) : null}
                  </div>

                  <span className="mc-detail__brand">{medicine.brand}</span>
                  <h1 className="mc-detail__title">{medicine.name}</h1>

                  <p className="mc-detail__price">
                    <span className="mc-detail__price-current">
                      {formatCurrency(medicine.price)}
                    </span>
                    {medicine.mrp > medicine.price ? (
                      <>
                        <span className="mc-detail__price-old">{formatCurrency(medicine.mrp)}</span>
                        <span className="mc-medicine-card__price-off">
                          {getDiscountPercent(medicine.price, medicine.mrp)}% off
                        </span>
                      </>
                    ) : null}
                  </p>

                  <span
                    className={'mc-stock' + (medicine.stock > 0 ? '' : ' mc-stock--out-of-stock')}
                  >
                    <span className="mc-stock__dot" aria-hidden="true" />
                    {getStockLabel(medicine.stock)}
                  </span>

                  <dl className="mc-detail__meta">
                    <div>
                      <dt className="mc-detail__meta-label">Category</dt>
                      <dd className="mc-detail__meta-value">
                        {MEDICINE_CATEGORY_LABELS[medicine.category]}
                      </dd>
                    </div>
                    <div>
                      <dt className="mc-detail__meta-label">Dosage form</dt>
                      <dd className="mc-detail__meta-value">
                        {DOSAGE_FORM_LABELS[medicine.dosageForm]}
                      </dd>
                    </div>
                    {medicine.strength ? (
                      <div>
                        <dt className="mc-detail__meta-label">Strength</dt>
                        <dd className="mc-detail__meta-value">{medicine.strength}</dd>
                      </div>
                    ) : null}
                    {medicine.packSize ? (
                      <div>
                        <dt className="mc-detail__meta-label">Pack size</dt>
                        <dd className="mc-detail__meta-value">{medicine.packSize}</dd>
                      </div>
                    ) : null}
                  </dl>

                  <p className="mc-detail__description">{medicine.description}</p>

                  {medicine.requiresPrescription ? (
                    <p className="mc-detail__notice">
                      <Info size={18} aria-hidden="true" />
                      <span>
                        A valid prescription is required for this medicine. Upload it in your
                        account and wait for the pharmacist to approve it before you place the
                        order.
                      </span>
                    </p>
                  ) : null}

                  <div className="mc-detail__actions">
                    <AddToCartButton medicine={medicine} block={false} />
                    <span className="mc-form-note">
                      Prescription rules are verified by the pharmacist and by the API, never by the
                      browser.
                    </span>
                  </div>
                </div>
              </article>
            ) : null}
          </div>
        </section>
      </main>
    </>
  );
}
