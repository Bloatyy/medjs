
import { redirect } from 'next/navigation';
import { SiteHeader } from '../../../components/SiteHeader';
import { getServerUser } from '../../../lib/session';
import { PrescriptionUploadForm } from '../../../components/prescriptions/PrescriptionUploadForm';

export const metadata = {
  title: 'Upload Prescription | MediCare+',
  description: 'Upload your medical prescription securely for pharmacist review.',
};

export const dynamic = 'force-dynamic';

export default async function PrescriptionUploadPage() {
  const user = await getServerUser();

  if (!user) {
    redirect('/login?returnTo=/prescriptions/upload');
  }

  return (
    <>
      <a className="mc-skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content" className="mc-section mc-section--subtle">
        <div className="mc-container mc-container--narrow">
          <PrescriptionUploadForm />
        </div>
      </main>
    </>
  );
}
