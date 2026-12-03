'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';

import { formatCurrency } from '@medicare/shared';

import { MedicineVisual } from '../MedicineVisual';
import { useCart } from './CartContext';
import { clearCart, removeCartItem, updateCartItem } from '../../lib/cartClient';

/** One line of the cart of a customer. */
function CartRow({
  item,
  isBusy,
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
          <span className="mc-stock mc-stock--in-stock">
            <span className="mc-stock__dot" aria-hidden="true" />
            {item.stock > 0 ? 'In stock' : 'Out of stock'}
          </span>
          {item.requiresPrescription ? (
            <span className="mc-badge mc-badge--danger">
              <FileText size={13} aria-hidden="true" />
              Prescription required
            </span>
          ) : null}
        </div>

        {isOutOfStock ? (
          <p className="mc-cart-item__warning" role="alert">
            Only {item.stock} unit(s) are left. Please lower the quantity.
          </p>
        ) : null}

        <div className="mc-cart-item__quantity">
          <button
            className="mc-btn mc-btn--soft mc-btn--sm"
            type="button"
            disabled={isBusy || item.quantity <= 1}
            onClick={() => onQuantityChange(item.medicineId, item.quantity - 1)}
            aria-label={'Lower the quantity of ' + item.name}
          >
            <span className="mc-btn__icon" aria-hidden="true">
              <Minus size={14} />
            </span>
            <span className="mc-visually-hidden">Lower the quantity</span>
          </button>

          <span className="mc-cart-item__quantity-value" aria-live="polite">
            {item.quantity}
          </span>

          <button
            className="mc-btn mc-btn--soft mc-btn--sm"
            type="button"
            disabled={isBusy}
            onClick={() => onQuantityChange(item.medicineId, item.quantity + 1)}
            aria-label={'Raise the quantity of ' + item.name}
          >
            <span className="mc-btn__icon" aria-hidden="true">
              <Plus size={14} />
            </span>
            <span className="mc-visually-hidden">Raise the quantity</span>
          </button>

          <button
            className="mc-btn mc-btn--ghost mc-btn--sm"
            type="button"
            disabled={isBusy}
            onClick={() => onRemove(item.medicineId)}
          >
            <span className="mc-btn__icon" aria-hidden="true">
              <Trash2 size={14} />
            </span>
            <span className="mc-btn__label">Remove</span>
          </button>
        </div>
      </div>

      <div className="mc-cart-item__price">
        <span className="mc-cart-item__price-unit">{formatCurrency(item.price)} each</span>
        <span className="mc-cart-item__price-total">{formatCurrency(item.lineTotal)}</span>
      </div>
    </article>
  );
}

/**
 * The cart of the signed-in customer.
 *
 * The cart belongs to the server: every change is a request to the API and
 * the answer of the API is what the page shows. The page is protected, but
 * the authorization always happens in the API.
 */
export function CartView() {
  const { cart, isLoading, error, reload, applyCart } = useCart();
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [failure, setFailure] = useState(null);

  const handleQuantityChange = async (medicineId, quantity) => {
    setBusyId(medicineId);
    setFailure(null);
    setNotice(null);

    try {
      const next = await updateCartItem(medicineId, quantity);

      applyCart(next);
      setNotice('The cart was updated.');
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The cart could not be updated.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (medicineId) => {
    setBusyId(medicineId);
    setFailure(null);
    setNotice(null);

    try {
      const next = await removeCartItem(medicineId);

      applyCart(next);
      setNotice('The medicine was removed from your cart.');
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The medicine could not be removed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async () => {
    setBusyId('clear');
    setFailure(null);
    setNotice(null);

    try {
      const next = await clearCart();

      applyCart(next);
      setNotice('Your cart is empty now.');
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The cart could not be emptied.');
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return (
      <p className="mc-catalog-status" role="status">
        Loading your cart...
      </p>
    );
  }

  if (error) {
    return (
      <div className="mc-state mc-state--error" role="alert">
        <h2 className="mc-state__title">The cart could not be loaded</h2>
        <p className="mc-state__description">{error}</p>
        <button className="mc-btn mc-btn--soft mc-btn--sm" type="button" onClick={reload}>
          <span className="mc-btn__label">Try again</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mc-cart">
      {notice ? (
        <p className="mc-alert mc-alert--success" role="status">
          {notice}
        </p>
      ) : null}

      {failure ? (
        <p className="mc-alert mc-alert--error" role="alert">
          {failure}
        </p>
      ) : null}

      {!cart || cart.items.length === 0 ? (
        <div className="mc-state">
          <span className="mc-state__icon" aria-hidden="true">
            <ShoppingBag size={24} />
          </span>
          <h2 className="mc-state__title">Your cart is empty</h2>
          <p className="mc-state__description">
            Browse the catalogue and add the medicines you need. Everything you add stays here until
            you check out.
          </p>
          <Link className="mc-btn mc-btn--primary mc-btn--md" href="/catalog">
            <span className="mc-btn__label">Browse the catalogue</span>
          </Link>
        </div>
      ) : (
        <>
          {cart.items.some((item) => item.requiresPrescription) ? (
            <div className="mc-callout mc-callout--warning">
              <FileText size={18} aria-hidden="true" />
              <p>
                <span className="mc-callout__title">Some medicines need a prescription</span>A
                pharmacist has to approve a valid prescription before those medicines can be
                dispatched. <Link href="/prescriptions">Upload or check your prescriptions</Link>
              </p>
            </div>
          ) : null}

          <div className="mc-cart__layout">
            <div className="mc-cart__items">
              {cart.items.map((item) => (
                <CartRow
                  key={item.medicineId}
                  item={item}
                  isBusy={busyId === item.medicineId}
                  onQuantityChange={(medicineId, quantity) =>
                    void handleQuantityChange(medicineId, quantity)
                  }
                  onRemove={(medicineId) => void handleRemove(medicineId)}
                />
              ))}

              <button
                className="mc-btn mc-btn--ghost mc-btn--sm"
                type="button"
                disabled={busyId !== null}
                onClick={() => void handleClear()}
              >
                <span className="mc-btn__icon" aria-hidden="true">
                  <Trash2 size={16} />
                </span>
                <span className="mc-btn__label">Clear the cart</span>
              </button>
            </div>

            <aside className="mc-cart__aside">
              <div className="mc-cart-totals">
                <div className="mc-cart-totals__row">
                  <span>Items</span>
                  <span>{cart.totals.itemCount}</span>
                </div>
                <div className="mc-cart-totals__row">
                  <span>Subtotal</span>
                  <span>{formatCurrency(cart.totals.subtotal)}</span>
                </div>
                <div className="mc-cart-totals__row">
                  <span>Delivery</span>
                  <span>
                    {cart.totals.shipping === 0 ? 'Free' : formatCurrency(cart.totals.shipping)}
                  </span>
                </div>
                <div className="mc-cart-totals__row mc-cart-totals__row--total">
                  <span>Total</span>
                  <span>{formatCurrency(cart.totals.total)}</span>
                </div>

                <Link className="mc-btn mc-btn--primary mc-btn--md mc-btn--block" href="/checkout">
                  <span className="mc-btn__label">Proceed to checkout</span>
                </Link>
              </div>

              <ul className="mc-assurance">
                <li className="mc-assurance__item">
                  <Truck size={16} aria-hidden="true" /> Free delivery on every order
                </li>
                <li className="mc-assurance__item">
                  <ShieldCheck size={16} aria-hidden="true" /> Dispensed by licensed pharmacists
                </li>
                <li className="mc-assurance__item">
                  <Lock size={16} aria-hidden="true" /> Pay securely on delivery
                </li>
                <li className="mc-assurance__item">
                  <RotateCcw size={16} aria-hidden="true" /> Cancel free of charge until we start
                  preparing it
                </li>
              </ul>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
