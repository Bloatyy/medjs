import { useEffect, useState } from 'react';

import {
  DOSAGE_FORM_LABELS,
  formatCurrency,
  getDiscountPercent,
  MEDICINE_CATEGORY_LABELS,
} from '@medicare/shared';
import { ArrowLeft, FileText, Info } from 'lucide-react';

import { DetailState } from '../components/catalog/CatalogStates';
import { MedicineVisual } from '../components/catalog/MedicineVisual';
import { StockBadge } from '../components/catalog/StockBadge';
import { AddToCartButton } from '../components/cart/AddToCartButton';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Badge } from '../components/ui/Badge';
import { getMedicineBySlug } from '../services/catalog';

export function MedicineDetailPage({ slug }) {
  const [medicine, setMedicine] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) {
      setStatus('error');
      setError('No medicine was requested.');
      return;
    }

    const controller = new AbortController();
    setStatus('loading');

    getMedicineBySlug(slug, controller.signal)
      .then((result) => {
        setMedicine(result);
        setStatus('success');
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The medicine could not be loaded.');
        setStatus('error');
      });

    return () => controller.abort();
  }, [slug]);

  return (
    <>
      <Header />

      <main id="main-content">
        <Section labelledBy="medicine-heading">
          <Container>
            <a className="mc-detail__back" href="#/catalog">
              <ArrowLeft size={16} aria-hidden="true" />
              Back to the catalogue
            </a>

            {status === 'loading' ? (
              <p className="mc-catalog-status" role="status">
                Loading the medicine...
              </p>
            ) : null}

            {status === 'error' ? (
              <DetailState
                title="This medicine could not be found"
                description={error ?? 'Unknown error'}
                action={
                  <a className="mc-btn mc-btn--soft mc-btn--sm" href="#/catalog">
                    Back to the catalogue
                  </a>
                }
              />
            ) : null}

            {status === 'success' && medicine ? (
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
                      <Badge tone="danger" icon={<FileText size={13} />}>
                        Prescription required
                      </Badge>
                    ) : (
                      <Badge tone="primary">No prescription needed</Badge>
                    )}
                    {medicine.isDemo ? <Badge tone="neutral">Demo data</Badge> : null}
                  </div>

                  <span className="mc-detail__brand">{medicine.brand}</span>
                  <h1 className="mc-detail__title" id="medicine-heading">
                    {medicine.name}
                  </h1>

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

                  <StockBadge stock={medicine.stock} />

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
                    <AddToCartButton medicine={medicine} />
                    <span className="mc-form-note">
                      Prescription rules are verified by the pharmacist and by the API, never by the
                      browser.
                    </span>
                  </div>
                </div>
              </article>
            ) : null}
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
