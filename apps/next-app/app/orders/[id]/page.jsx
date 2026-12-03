
import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';

import { SiteHeader } from '../../../components/SiteHeader';
import { OrderDetailView } from '../../../components/orders/OrderDetailView';
import { getServerOrderDetail } from '../../../lib/orders';
import { getServerUser } from '../../../lib/session';

export const metadata = {
  title: 'Order Tracking & Details | MediCare+',
  description: 'View order items, delivery timeline and invoice.',
};

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({ params }) {
  const user = await getServerUser();
  const { id } = await params;

  if (!user) {
    redirect(`/login?next=/orders/${encodeURIComponent(id)}`);
  }

  const order = await getServerOrderDetail(id);
  if (!order) {
    notFound();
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
            <OrderDetailView initialOrder={order} />
          </div>
        </section>
      </main>
    </>
  );
}
