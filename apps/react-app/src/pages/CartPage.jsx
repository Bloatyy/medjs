import { useState } from 'react';

import { FileText, Lock, RotateCcw, ShieldCheck, ShoppingBag, Trash2, Truck } from 'lucide-react';

import { useAuth } from '../auth/authContext';
import { CartItemRow } from '../components/cart/CartItemRow';
import { CheckoutSteps } from '../components/cart/CheckoutSteps';
import { CartTotalsPanel } from '../components/cart/CartTotalsPanel';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Button, ButtonLink } from '../components/ui/Button';
import { useCart } from '../cart/cartContext';
import {
  buildCatalogHash,
  buildCheckoutHash,
  buildLoginHash,
  buildPrescriptionsHash,
} from '../router/routes';
import { clearCart, removeCartItem, updateCartItem } from '../services/cart';

/**
 * The cart of the signed-in customer.
 *
 * The cart belongs to the server: every change is a request to the API and
 * the answer of the API is what the page shows. The page is protected, but
 * the authorization always happens in the API.
 */
export function CartPage() {
  const { status: authStatus, user } = useAuth();
  const { cart, isLoading, error, reload, applyCart } = useCart();
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [failure, setFailure] = useState(null);

  const isCustomer = user !== null && user.role === 'customer';
  const needsPrescription = cart?.items.some((item) => item.requiresPrescription) ?? false;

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

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="cart-heading">
          <Container>
            {isCustomer ? <CheckoutSteps current={1} /> : null}

            <span className="mc-eyebrow">Your cart</span>
            <h1 className="mc-page-title" id="cart-heading">
              Review your cart
            </h1>
            <p className="mc-page-lead">
              Check the quantities, then continue to delivery. Prices and stock are always live from
              our pharmacy, and everything is confirmed once more when you place the order.
            </p>

            {authStatus === 'loading' ? (
              <p className="mc-catalog-status" role="status">
                Checking your session...
              </p>
            ) : null}

            {authStatus === 'anonymous' ? (
              <div className="mc-account__locked">
                <p className="mc-account__locked-text">Sign in to see the cart of your account.</p>
                <ButtonLink href={buildLoginHash()}>Sign in</ButtonLink>
              </div>
            ) : null}

            {authStatus === 'authenticated' && !isCustomer ? (
              <div className="mc-state mc-state--error" role="alert">
                <h2 className="mc-state__title">This area is for customers</h2>
                <p className="mc-state__description">Only a customer account owns a cart.</p>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isCustomer ? (
              <>
                {isLoading ? (
                  <p className="mc-catalog-status" role="status">
                    Loading your cart...
                  </p>
                ) : null}

                {!isLoading && error ? (
                  <div className="mc-state mc-state--error" role="alert">
                    <h2 className="mc-state__title">The cart could not be loaded</h2>
                    <p className="mc-state__description">{error}</p>
                    <Button variant="secondary" onClick={reload}>
                      Try again
                    </Button>
                  </div>
                ) : null}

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

                {!isLoading && !error && cart && cart.items.length === 0 ? (
                  <div className="mc-state">
                    <span className="mc-state__icon" aria-hidden="true">
                      <ShoppingBag size={24} />
                    </span>
                    <h2 className="mc-state__title">Your cart is empty</h2>
                    <p className="mc-state__description">
                      Browse the catalogue and add the medicines you need. Everything you add stays
                      here until you check out.
                    </p>
                    <ButtonLink href={buildCatalogHash({})}>Browse the catalogue</ButtonLink>
                  </div>
                ) : null}

                {!isLoading && !error && cart && cart.items.length > 0 ? (
                  <div className="mc-cart">
                    {needsPrescription ? (
                      <div className="mc-callout mc-callout--warning">
                        <FileText size={18} aria-hidden="true" />
                        <p>
                          <span className="mc-callout__title">
                            Some medicines need a prescription
                          </span>
                          A pharmacist has to approve a valid prescription before those medicines
                          can be dispatched.{' '}
                          <a href={buildPrescriptionsHash()}>Upload or check your prescriptions</a>
                        </p>
                      </div>
                    ) : null}

                    <div className="mc-cart__layout">
                      <div className="mc-cart__items">
                        {cart.items.map((item) => (
                          <CartItemRow
                            key={item.medicineId}
                            item={item}
                            isBusy={busyId === item.medicineId}
                            onQuantityChange={(medicineId, quantity) =>
                              void handleQuantityChange(medicineId, quantity)
                            }
                            onRemove={(medicineId) => void handleRemove(medicineId)}
                          />
                        ))}

                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyId !== null}
                          onClick={() => void handleClear()}
                          iconLeft={<Trash2 size={16} />}
                        >
                          Clear the cart
                        </Button>
                      </div>

                      <aside className="mc-cart__aside">
                        <CartTotalsPanel
                          totals={cart.totals}
                          actionLabel="Proceed to checkout"
                          actionHref={buildCheckoutHash()}
                        />

                        <ul className="mc-assurance">
                          <li className="mc-assurance__item">
                            <Truck size={16} aria-hidden="true" /> Free delivery on every order
                          </li>
                          <li className="mc-assurance__item">
                            <ShieldCheck size={16} aria-hidden="true" /> Dispensed by licensed
                            pharmacists
                          </li>
                          <li className="mc-assurance__item">
                            <Lock size={16} aria-hidden="true" /> Pay securely on delivery
                          </li>
                          <li className="mc-assurance__item">
                            <RotateCcw size={16} aria-hidden="true" /> Cancel free of charge until
                            we start preparing it
                          </li>
                        </ul>
                      </aside>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
