
import { redirect } from 'next/navigation';

import { AccountProfile } from '../../components/auth/AccountProfile';
import { SiteHeader } from '../../components/SiteHeader';
import { getServerUser } from '../../lib/session';

export const metadata = {
  title: 'Your account | MediCare+',
  description: 'Manage your MediCare+ account details.',
};

/** The page depends on the session cookie, so it is never cached. */
export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  // The API decides whether the visitor has a session. The redirect is only
  // a convenience: the protected data is never rendered without it.
  const user = await getServerUser();

  if (!user) {
    redirect('/login?next=/account');
  }

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        <section className="mc-section mc-section--subtle">
          <div className="mc-container mc-container--narrow">
            <AccountProfile initialUser={user} />
          </div>
        </section>
      </main>
    </>
  );
}
