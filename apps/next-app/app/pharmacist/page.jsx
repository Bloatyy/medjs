
import { redirect } from 'next/navigation';
import { USER_ROLES } from '@medicare/shared';

import { SiteHeader } from '../../components/SiteHeader';
import { getServerUser } from '../../lib/session';
import { getPharmacistOverviewServer } from '../../lib/pharmacist';
import { PharmacistDashboardView } from '../../components/pharmacist/PharmacistDashboardView';

export const metadata = {
  title: 'Pharmacist Dashboard | MediCare+',
  description: 'Review patient prescriptions and dispense pharmacy orders.',
};

export const dynamic = 'force-dynamic';

export default async function PharmacistPage() {
  const user = await getServerUser();

  if (!user) {
    redirect('/login?returnTo=/pharmacist');
  }

  if (user.role !== USER_ROLES.PHARMACIST) {
    return (
      <>
        <SiteHeader />
        <main className="mc-section mc-section--subtle">
          <div className="mc-container">
            <div className="mc-state mc-state--error">
              <h2>Pharmacist credentials required</h2>
              <p>Only registered pharmacists may access this clinical verification page.</p>
              <a href="/login" className="mc-btn mc-btn--primary">
                Sign in as Pharmacist
              </a>
            </div>
          </div>
        </main>
      </>
    );
  }

  const overview = await getPharmacistOverviewServer();

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content" className="mc-section mc-section--subtle">
        <div className="mc-container">
          <PharmacistDashboardView initialOverview={overview} pharmacistUser={user} />
        </div>
      </main>
    </>
  );
}
