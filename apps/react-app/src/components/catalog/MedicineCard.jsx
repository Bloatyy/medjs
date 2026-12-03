import { formatCurrency, getDiscountPercent, MEDICINE_CATEGORY_LABELS } from '@medicare/shared';
import { ArrowRight, FileText } from 'lucide-react';

import { buildMedicineHash } from '../../router/routes';
import { AddToCartButton } from '../cart/AddToCartButton';
import { Badge } from '../ui/Badge';
import { ButtonLink } from '../ui/Button';
import { MedicineVisual } from './MedicineVisual';
import { StockBadge } from './StockBadge';

/** A single medicine in the catalogue grid. */
export function MedicineCard({ medicine, index = 0 }) {
  const discount = getDiscountPercent(medicine.price, medicine.mrp);
  const categoryLabel = MEDICINE_CATEGORY_LABELS[medicine.category];

  return (
    <article
      className="mc-medicine-card"
      data-reveal
      style={{ transitionDelay: index * 60 + 'ms' }}
    >
      <div className="mc-medicine-card__media">
        <MedicineVisual
          dosageForm={medicine.dosageForm}
          strength={medicine.strength}
          packSize={medicine.packSize}
          imageUrl={medicine.imageUrl}
          name={medicine.name}
        />

        <div className="mc-medicine-card__flags">
          {medicine.requiresPrescription ? (
            <Badge tone="danger" icon={<FileText size={13} />}>
              Prescription required
            </Badge>
          ) : null}
          {medicine.isDemo ? <Badge tone="neutral">Demo data</Badge> : null}
        </div>
      </div>

      <div className="mc-medicine-card__body">
        <span className="mc-medicine-card__brand">{medicine.brand}</span>
        <h3 className="mc-medicine-card__title">
          <a href={buildMedicineHash(medicine.slug)}>{medicine.name}</a>
        </h3>
        <span className="mc-medicine-card__category">{categoryLabel}</span>

        <StockBadge stock={medicine.stock} />

        <p className="mc-medicine-card__price">
          <span className="mc-medicine-card__price-current">{formatCurrency(medicine.price)}</span>
          {medicine.mrp > medicine.price ? (
            <>
              <span className="mc-medicine-card__price-old">{formatCurrency(medicine.mrp)}</span>
              {discount !== null ? (
                <span className="mc-medicine-card__price-off">{discount}% off</span>
              ) : null}
            </>
          ) : null}
        </p>

        <div className="mc-medicine-card__footer">
          <ButtonLink
            variant="secondary"
            size="sm"
            block
            href={buildMedicineHash(medicine.slug)}
            iconRight={<ArrowRight size={16} />}
          >
            View details
          </ButtonLink>

          <AddToCartButton medicine={medicine} size="sm" block />
        </div>
      </div>
    </article>
  );
}
