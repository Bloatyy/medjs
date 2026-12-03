
import { redirect } from 'next/navigation';

import { CartView } from '../../components/cart/CartView';
import { CheckoutSteps } from '../../components/cart/CheckoutSteps';
import { SiteHeader } from '../../components/SiteHeader';
import { getServerUser } from '../../lib/session';

export const metadata = {
  title: 'Your cart | MediCare+',
  description: 'The medicines you want to order from MediCare+.',
};

/** The page depends on the session cookie, so it is never cached. */
export const dynamic = 'force-dynamic';

export default async function CartPage() {
  // The API decides whether the visitor has a session. The redirect is only
  // a convenience: the protected data is never rendered without it.
  const user = await getServerUser();

  if (!user) {
    redirect('/login?next=/cart');
  }

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <section className="mc-section mc-section--subtle">
          <div className="mc-container">
            {user.role === 'customer' ? <CheckoutSteps current={1} /> : null}

            <span className="mc-eyebrow">Your cart</span>
            <h1 className="mc-page-title">Review your cart</h1>
            <p className="mc-page-lead">
              Check the quantities, then continue to delivery. Prices and stock are always live from
              our pharmacy, and everything is confirmed once more when you place the order.
            </p>

            {user.role === 'customer' ? (
              <CartView />
            ) : (
              <div className="mc-state mc-state--error" role="alert">
                <h2 className="mc-state__title">This area is for customers</h2>
                <p className="mc-state__description">Only a customer account owns a cart.</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
