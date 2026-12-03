

import { LoginForm } from '../../components/auth/LoginForm';
import { SiteHeader } from '../../components/SiteHeader';
import { sanitizeReturnPath } from '../../lib/returnPath';

export const metadata = {
  title: 'Sign in | MediCare+',
  description: 'Sign in to your MediCare+ account to manage prescriptions, orders and addresses.',
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const requested = params.next;
  // Only a path of this storefront is accepted: "//host" would otherwise
  // send the visitor to another site after signing in (open redirect).
  const nextPath = sanitizeReturnPath(requested) ?? '/account';

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <section className="mc-section mc-section--subtle">
          <div className="mc-container mc-container--narrow">
            <LoginForm nextPath={nextPath} />
          </div>
        </section>
      </main>
    </>
  );
}
