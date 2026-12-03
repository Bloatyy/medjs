
import { redirect } from 'next/navigation';
import { SiteHeader } from '../../components/SiteHeader';
import { getServerUser } from '../../lib/session';
import { listMyPrescriptionsServer } from '../../lib/prescriptions';
import { PrescriptionListView } from '../../components/prescriptions/PrescriptionListView';

export const metadata = {
  title: 'My Prescriptions | MediCare+',
  description: 'View your uploaded prescriptions and check their review status.',
};

export const dynamic = 'force-dynamic';

export default async function PrescriptionsPage({ searchParams }) {
  const user = await getServerUser();

  if (!user) {
    redirect('/login?returnTo=/prescriptions');
  }

  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const data = await listMyPrescriptionsServer(page);

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content" className="mc-section mc-section--subtle">
        <div className="mc-container">
          <PrescriptionListView initialData={data} />
        </div>
      </main>
    </>
  );
}
