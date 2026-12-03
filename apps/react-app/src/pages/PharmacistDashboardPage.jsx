import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Package, Stethoscope } from 'lucide-react';

import { PRESCRIPTION_STATUSES, canReviewPrescriptions, formatCurrency } from '@medicare/shared';

import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { useAuth } from '../auth/authContext';
import { listPrescriptionQueue, reviewPrescription } from '../services/prescriptions';
import { getPharmacistOverview, listStaffOrders, updateOrderStatus } from '../services/staffOrders';
import { buildPharmacistPrescriptionDetailHash } from '../router/routes';

export function PharmacistDashboardPage() {
  const { status: authStatus, user } = useAuth();
  const [activeTab, setActiveTab] = useState('prescriptions');

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Prescriptions queue state
  const [prescriptions, setPrescriptions] = useState([]);
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState(null);

  // Fulfilment orders state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [error, setError] = useState(null);

  const isPharmacist = user !== null && canReviewPrescriptions(user.role);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const data = await getPharmacistOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load overview');
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadPrescriptions = useCallback(async () => {
    setPrescriptionsLoading(true);
    try {
      const data = await listPrescriptionQueue({ status: statusFilter });
      setPrescriptions(data.prescriptions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load prescriptions');
    } finally {
      setPrescriptionsLoading(false);
    }
  }, [statusFilter]);

  const loadFulfilmentOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const data = await listStaffOrders();
      // Pharmacists focus on processing and ready for dispatch orders
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders');
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'authenticated' && isPharmacist) {
      loadOverview();
    }
  }, [authStatus, isPharmacist, loadOverview]);

  useEffect(() => {
    if (activeTab === 'prescriptions') loadPrescriptions();
    if (activeTab === 'fulfilment') loadFulfilmentOrders();
  }, [activeTab, loadPrescriptions, loadFulfilmentOrders]);

  if (authStatus === 'loading') {
    return (
      <>
        <Header />
        <main className="mc-section">
          <Container>Loading pharmacist dashboard...</Container>
        </main>
        <Footer />
      </>
    );
  }

  if (authStatus !== 'authenticated' || !isPharmacist) {
    return (
      <>
        <Header />
        <main className="mc-section">
          <Container>
            <div className="mc-state mc-state--error">
              <h2>Pharmacist credentials required</h2>
              <p>
                Only registered and licensed pharmacists can access prescription review and
                fulfilment.
              </p>
              <a href="#/login" className="mc-btn mc-btn--primary">
                Sign in as Pharmacist
              </a>
            </div>
          </Container>
        </main>
        <Footer />
      </>
    );
  }

  const handleReviewAction = async (rxId, decision) => {
    let rejectionReason;
    if (decision === 'reject') {
      const reason = prompt('Please specify the clinical reason for rejecting this prescription:');
      if (!reason || !reason.trim()) {
        alert('Rejection requires a documented clinical reason.');
        return;
      }
      rejectionReason = reason.trim();
    }

    try {
      await reviewPrescription(rxId, { decision, rejectionReason });
      await loadPrescriptions();
      await loadOverview();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to record prescription decision');
    }
  };

  const handleOrderDispense = async (order, nextStatus) => {
    try {
      await updateOrderStatus(
        order.id,
        nextStatus,
        `Dispensing confirmed by Pharmacist ${user.name}`,
      );
      await loadFulfilmentOrders();
      await loadOverview();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update order status');
    }
  };

  return (
    <>
      <Header />
      <main id="main-content">
        <Section tone="subtle">
          <Container>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--mc-space-6)',
                flexWrap: 'wrap',
                gap: 'var(--mc-space-4)',
              }}
            >
              <div>
                <span
                  className="mc-eyebrow"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Stethoscope size={16} /> Pharmacy Fulfilment & Clinical Verification
                </span>
                <h1 className="mc-page-title" style={{ margin: 'var(--mc-space-2) 0' }}>
                  Pharmacist Dashboard
                </h1>
                <p className="mc-page-lead" style={{ margin: 0 }}>
                  Licensed Reviewer: <strong>{user.name}</strong> ({user.email})
                </p>
              </div>
            </div>

            {error ? (
              <div
                className="mc-alert mc-alert--danger"
                style={{ marginBottom: 'var(--mc-space-6)' }}
              >
                <AlertCircle size={20} />
                <div>{error}</div>
              </div>
            ) : null}

            {/* Operational metrics */}
            {overviewLoading ? (
              <p>Loading operational summary...</p>
            ) : overview ? (
              <div className="mc-admin__grid" style={{ marginBottom: 'var(--mc-space-6)' }}>
                <div className="mc-admin__card">
                  <span className="mc-admin__card-title">Pending Rx Reviews</span>
                  <div
                    className="mc-admin__card-metric"
                    style={{
                      color:
                        overview.pendingPrescriptionsCount > 0 ? 'var(--mc-warning)' : undefined,
                    }}
                  >
                    {overview.pendingPrescriptionsCount}
                  </div>
                  <span className="mc-admin__card-note">Awaiting clinical approval</span>
                </div>
                <div className="mc-admin__card">
                  <span className="mc-admin__card-title">Approved Prescriptions</span>
                  <div className="mc-admin__card-metric" style={{ color: 'var(--mc-success)' }}>
                    {overview.approvedPrescriptionsCount}
                  </div>
                  <span className="mc-admin__card-note">Ready for order checkout</span>
                </div>
                <div className="mc-admin__card">
                  <span className="mc-admin__card-title">Processing Orders</span>
                  <div className="mc-admin__card-metric">{overview.processingOrdersCount}</div>
                  <span className="mc-admin__card-note">Active pharmacy dispensing</span>
                </div>
                <div className="mc-admin__card">
                  <span className="mc-admin__card-title">Ready for Dispatch</span>
                  <div className="mc-admin__card-metric" style={{ color: 'var(--mc-primary)' }}>
                    {overview.readyForDispatchOrdersCount}
                  </div>
                  <span className="mc-admin__card-note">Packaged orders</span>
                </div>
              </div>
            ) : null}

            {/* Navigation Tabs */}
            <div className="mc-admin__tabs" role="tablist">
              <button
                type="button"
                className={`mc-admin__tab ${activeTab === 'prescriptions' ? 'mc-admin__tab--active' : ''}`}
                onClick={() => setActiveTab('prescriptions')}
              >
                <FileText size={16} /> Prescription Review Queue
              </button>
              <button
                type="button"
                className={`mc-admin__tab ${activeTab === 'fulfilment' ? 'mc-admin__tab--active' : ''}`}
                onClick={() => setActiveTab('fulfilment')}
              >
                <Package size={16} /> Pharmacy Fulfilment & Orders
              </button>
            </div>

            {/* TAB: PRESCRIPTIONS */}
            {activeTab === 'prescriptions' && (
              <div>
                <div className="mc-admin__toolbar">
                  <div className="mc-admin__filters">
                    <select
                      className="mc-select"
                      value={statusFilter || ''}
                      onChange={(e) =>
                        setStatusFilter((e.target.value) || null)
                      }
                    >
                      <option value="">All Prescriptions</option>
                      <option value={PRESCRIPTION_STATUSES.PENDING}>Pending Review</option>
                      <option value={PRESCRIPTION_STATUSES.APPROVED}>Approved</option>
                      <option value={PRESCRIPTION_STATUSES.REJECTED}>Rejected</option>
                    </select>
                  </div>
                </div>

                <div className="mc-admin__table-container">
                  <table className="mc-admin__table">
                    <thead>
                      <tr>
                        <th>Document</th>
                        <th>Uploaded Date</th>
                        <th>File Size</th>
                        <th>Status</th>
                        <th>Reviewer Info</th>
                        <th>Clinical Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prescriptionsLoading ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            Loading queue...
                          </td>
                        </tr>
                      ) : prescriptions.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            No prescriptions in queue
                          </td>
                        </tr>
                      ) : (
                        prescriptions.map((rx) => (
                          <tr key={rx.id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{rx.originalFileName}</div>
                              <a
                                href={buildPharmacistPrescriptionDetailHash(rx.id)}
                                style={{
                                  fontSize: 'var(--mc-text-xs)',
                                  color: 'var(--mc-primary)',
                                  textDecoration: 'underline',
                                }}
                              >
                                View Document Detail
                              </a>
                            </td>
                            <td>{new Date(rx.createdAt).toLocaleDateString()}</td>
                            <td>{(rx.fileSize / 1024).toFixed(0)} KB</td>
                            <td>
                              <Badge
                                tone={
                                  rx.status === 'approved'
                                    ? 'primary'
                                    : rx.status === 'rejected'
                                      ? 'danger'
                                      : 'accent'
                                }
                              >
                                {rx.status}
                              </Badge>
                            </td>
                            <td>
                              {rx.reviewedBy ? (
                                <div style={{ fontSize: 'var(--mc-text-xs)' }}>
                                  Reviewed{' '}
                                  {rx.reviewedAt
                                    ? new Date(rx.reviewedAt).toLocaleDateString()
                                    : ''}
                                  {rx.rejectionReason ? (
                                    <div style={{ color: 'var(--mc-danger)' }}>
                                      Reason: {rx.rejectionReason}
                                    </div>
                                  ) : null}
                                </div>
                              ) : (
                                <span
                                  style={{
                                    color: 'var(--mc-text-muted)',
                                    fontSize: 'var(--mc-text-xs)',
                                  }}
                                >
                                  Awaiting review
                                </span>
                              )}
                            </td>
                            <td>
                              {rx.status === 'pending' ? (
                                <div style={{ display: 'flex', gap: 'var(--mc-space-2)' }}>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => handleReviewAction(rx.id, 'approve')}
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => handleReviewAction(rx.id, 'reject')}
                                  >
                                    Reject
                                  </Button>
                                </div>
                              ) : (
                                <span
                                  style={{
                                    color: 'var(--mc-text-muted)',
                                    fontSize: 'var(--mc-text-xs)',
                                  }}
                                >
                                  Decision Recorded
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: FULFILMENT */}
            {activeTab === 'fulfilment' && (
              <div>
                <div className="mc-admin__table-container">
                  <table className="mc-admin__table">
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Prescription Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Pharmacy Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordersLoading ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            Loading fulfilment orders...
                          </td>
                        </tr>
                      ) : orders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            No orders found
                          </td>
                        </tr>
                      ) : (
                        orders.map((o) => (
                          <tr key={o.id}>
                            <td style={{ fontFamily: 'var(--mc-font-mono)', fontWeight: 600 }}>
                              {o.orderNumber}
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{o.deliveryAddress?.fullName}</div>
                              <div
                                style={{
                                  fontSize: 'var(--mc-text-xs)',
                                  color: 'var(--mc-text-muted)',
                                }}
                              >
                                {o.deliveryAddress?.city}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontSize: 'var(--mc-text-xs)' }}>
                                {o.items.map((it) => (
                                  <div key={it.medicineId}>
                                    {it.name} x {it.quantity}{' '}
                                    {it.requiresPrescription ? (
                                      <Badge tone="accent">Rx</Badge>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td>
                              <strong>{formatCurrency(o.total)}</strong>
                            </td>
                            <td>
                              <Badge
                                tone={
                                  o.status === 'delivered'
                                    ? 'primary'
                                    : o.status === 'cancelled'
                                      ? 'danger'
                                      : 'neutral'
                                }
                              >
                                {o.status}
                              </Badge>
                            </td>
                            <td>
                              {o.status === 'confirmed' && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleOrderDispense(o, 'processing')}
                                >
                                  Start Dispensing
                                </Button>
                              )}
                              {o.status === 'processing' && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleOrderDispense(o, 'ready_for_dispatch')}
                                >
                                  Verify & Ready
                                </Button>
                              )}
                              {[
                                'ready_for_dispatch',
                                'shipped',
                                'out_for_delivery',
                                'delivered',
                              ].includes(o.status) && (
                                <span
                                  style={{
                                    color: 'var(--mc-success)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: 'var(--mc-text-xs)',
                                  }}
                                >
                                  <CheckCircle2 size={14} /> Verified
                                </span>
                              )}
                              {o.status === 'cancelled' && (
                                <span
                                  style={{
                                    color: 'var(--mc-danger)',
                                    fontSize: 'var(--mc-text-xs)',
                                  }}
                                >
                                  Cancelled
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Container>
        </Section>
      </main>
      <Footer />
    </>
  );
}
