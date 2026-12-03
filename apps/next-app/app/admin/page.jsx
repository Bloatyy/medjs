
import { redirect } from 'next/navigation';
import { USER_ROLES } from '@medicare/shared';

import { SiteHeader } from '../../components/SiteHeader';
import { getServerUser } from '../../lib/session';
import { getAdminOverviewServer } from '../../lib/admin';
import { AdminDashboardView } from '../../components/admin/AdminDashboardView';

export const metadata = {
  title: 'Administrator Console | MediCare+',
  description: 'Manage users, inventory, orders and view real-time platform metrics.',
};

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getServerUser();

  if (!user) {
    redirect('/login?returnTo=/admin');
  }

  if (user.role !== USER_ROLES.ADMIN) {
    return (
      <>
        <SiteHeader />
        <main className="mc-section mc-section--subtle">
          <div className="mc-container">
            <div className="mc-state mc-state--error">
              <h2>Administrator access required</h2>
              <p>You must be signed in with an administrator account to view this page.</p>
              <a href="/login" className="mc-btn mc-btn--primary">
                Sign in as Administrator
              </a>
            </div>
          </div>
        </main>
      </>
    );
  }

  const metrics = await getAdminOverviewServer();

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content" className="mc-section mc-section--subtle">
        <div className="mc-container">
          <AdminDashboardView initialMetrics={metrics} adminUser={user} />
        </div>
      </main>
    </>
  );
}
