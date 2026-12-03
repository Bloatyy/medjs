
import { redirect } from 'next/navigation';

import { CheckoutSteps } from '../../components/cart/CheckoutSteps';
import { CheckoutView } from '../../components/cart/CheckoutView';
import { SiteHeader } from '../../components/SiteHeader';
import { getServerUser } from '../../lib/session';

export const metadata = {
  title: 'Checkout | MediCare+',
  description: 'Confirm the delivery address and place your MediCare+ order.',
};

/** The page depends on the session cookie, so it is never cached. */
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  // The API decides whether the visitor has a session. The redirect is only
  // a convenience: the protected data is never rendered without it.
  const user = await getServerUser();

  if (!user) {
    redirect('/login?next=/checkout');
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
            {user.role === 'customer' ? <CheckoutSteps current={2} /> : null}

            <span className="mc-eyebrow">Checkout</span>
            <h1 className="mc-page-title">Where should we deliver your order?</h1>
            <p className="mc-page-lead">
              We check stock and prescriptions one last time when you place the order. Nothing is
              charged online: you pay in cash when your medicines arrive.
            </p>

            {user.role === 'customer' ? (
              <CheckoutView />
            ) : (
              <div className="mc-state mc-state--error" role="alert">
                <h2 className="mc-state__title">This area is for customers</h2>
                <p className="mc-state__description">Only a customer account can place an order.</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
