import { formatCurrency } from '@medicare/shared';
import { FileText, Minus, Plus, Trash2 } from 'lucide-react';

import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { MedicineVisual } from '../catalog/MedicineVisual';
import { StockBadge } from '../catalog/StockBadge';

/** One line of the cart of a customer. */
export function CartItemRow({
  item,
  isBusy = false,
  onQuantityChange,
  onRemove,
}) {
  const isOutOfStock = item.stock < item.quantity;

  return (
    <article className="mc-cart-item">
      <div className="mc-cart-item__media">
        <MedicineVisual
          dosageForm={item.dosageForm}
          strength={item.strength}
          packSize={item.packSize}
          imageUrl={item.imageUrl}
          name={item.name}
        />
      </div>

      <div className="mc-cart-item__body">
        <span className="mc-cart-item__brand">{item.brand}</span>
        <h3 className="mc-cart-item__title">{item.name}</h3>

        <div className="mc-cart-item__flags">
          <StockBadge stock={item.stock} />
          {item.requiresPrescription ? (
            <Badge tone="danger" icon={<FileText size={13} />}>
              Prescription required
            </Badge>
          ) : null}
        </div>

        {isOutOfStock ? (
          <p className="mc-cart-item__warning" role="alert">
            Only {item.stock} unit(s) are left. Please lower the quantity.
          </p>
        ) : null}

        <div className="mc-cart-item__quantity">
          <Button
            variant="soft"
            size="sm"
            disabled={isBusy || item.quantity <= 1}
            onClick={() => onQuantityChange(item.medicineId, item.quantity - 1)}
            aria-label={'Lower the quantity of ' + item.name}
            iconLeft={<Minus size={14} />}
          >
            <span className="mc-visually-hidden">Lower the quantity</span>
          </Button>

          <span className="mc-cart-item__quantity-value" aria-live="polite">
            {item.quantity}
          </span>

          <Button
            variant="soft"
            size="sm"
            disabled={isBusy}
            onClick={() => onQuantityChange(item.medicineId, item.quantity + 1)}
            aria-label={'Raise the quantity of ' + item.name}
            iconLeft={<Plus size={14} />}
          >
            <span className="mc-visually-hidden">Raise the quantity</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            disabled={isBusy}
            onClick={() => onRemove(item.medicineId)}
            iconLeft={<Trash2 size={14} />}
          >
            Remove
          </Button>
        </div>
      </div>

      <div className="mc-cart-item__price">
        <span className="mc-cart-item__price-unit">{formatCurrency(item.price)} each</span>
        <span className="mc-cart-item__price-total">{formatCurrency(item.lineTotal)}</span>
      </div>
    </article>
  );
}
