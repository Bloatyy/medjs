import { formatCurrency, getDiscountPercent, MEDICINE_CATEGORY_LABELS } from '@medicare/shared';
import { ArrowRight, FileText } from 'lucide-react';

import { AddToCartButton } from './cart/AddToCartButton';
import { MedicineVisual } from './MedicineVisual';

function getStockLabel(stock) {
  if (stock <= 0) {
    return 'Out of stock';
  }

  if (stock <= 5) {
    return 'Only ' + stock + ' left';
  }

  return 'In stock';
}

function getStockTone(stock) {
  if (stock <= 0) {
    return ' mc-stock--out-of-stock';
  }

  if (stock <= 5) {
    return ' mc-stock--low-stock';
  }

  return '';
}

/** A single medicine in the catalogue grid. */
export function MedicineCard({ medicine }) {
  const discount = getDiscountPercent(medicine.price, medicine.mrp);

  return (
    <article className="mc-medicine-card">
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
            <span className="mc-badge mc-badge--danger">
              <FileText size={13} aria-hidden="true" />
              Prescription required
            </span>
          ) : null}
          {medicine.isDemo ? <span className="mc-badge mc-badge--neutral">Demo data</span> : null}
        </div>
      </div>

      <div className="mc-medicine-card__body">
        <span className="mc-medicine-card__brand">{medicine.brand}</span>
        <h3 className="mc-medicine-card__title">
          <a href={'/medicine/' + medicine.slug}>{medicine.name}</a>
        </h3>
        <span className="mc-medicine-card__category">
          {MEDICINE_CATEGORY_LABELS[medicine.category]}
        </span>

        <span className={'mc-stock' + getStockTone(medicine.stock)}>
          <span className="mc-stock__dot" aria-hidden="true" />
          {getStockLabel(medicine.stock)}
        </span>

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
          <AddToCartButton medicine={medicine} />
          <a
            className="mc-btn mc-btn--secondary mc-btn--sm mc-btn--block"
            href={'/medicine/' + medicine.slug}
          >
            <span className="mc-btn__label">View details</span>
            <span className="mc-btn__icon" aria-hidden="true">
              <ArrowRight size={16} />
            </span>
          </a>
        </div>
      </div>
    </article>
  );
}
