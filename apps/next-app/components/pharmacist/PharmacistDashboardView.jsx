'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Package,
  Stethoscope,
} from 'lucide-react';

import {
  getPharmacistOverviewClient,
  listPrescriptionsClient,
  listStaffOrdersClient,
  reviewPrescriptionClient,
  updateOrderStatusClient,
} from '../../lib/pharmacistClient';

export function PharmacistDashboardView({
  initialOverview,
  pharmacistUser,
}) {
  const [tab, setTab] = useState('prescriptions');
  const [overview, setOverview] = useState(initialOverview);

  // Queue state
  const [prescriptions, setPrescriptions] = useState([]);
  const [statusFilter, setStatusFilter] = useState(null);

  // Orders state
  const [orders, setOrders] = useState([]);

  const loadOverview = async () => {
    try {
      const data = await getPharmacistOverviewClient();
      setOverview(data);
    } catch {
      // ignore
    }
  };

  const loadPrescriptions = async () => {
    try {
      const data = await listPrescriptionsClient(statusFilter);
      setPrescriptions(data.prescriptions);
    } catch {
      // ignore
    }
  };

  const loadOrders = async () => {
    try {
      const data = await listStaffOrdersClient();
      setOrders(data.orders);
    } catch {
      // ignore
    }
  };

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    if (nextTab === 'prescriptions') loadPrescriptions();
    if (nextTab === 'fulfilment') loadOrders();
  };

  const handleReviewAction = async (rxId, decision) => {
    let rejectionReason;
    if (decision === 'reject') {
      const reason = prompt('Please specify the clinical reason for rejection:');
      if (!reason || !reason.trim()) {
        alert('A reason is required to reject a prescription.');
        return;
      }
      rejectionReason = reason.trim();
    }

    try {
      await reviewPrescriptionClient(rxId, decision, rejectionReason);
      loadPrescriptions();
      loadOverview();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error reviewing prescription');
    }
  };

  const handleDispenseAction = async (order, nextStatus) => {
    try {
      await updateOrderStatusClient(order.id, nextStatus, `Dispensed by Pharmacist ${pharmacistUser.name}`);
      loadOrders();
      loadOverview();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error updating order status');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 'var(--mc-space-6)' }}>
        <span className="mc-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Stethoscope size={16} /> Clinical Pharmacy & Fulfilment
        </span>
        <h1 className="mc-page-title" style={{ margin: 'var(--mc-space-2) 0' }}>
          Pharmacist Verification Console
        </h1>
        <p className="mc-page-lead" style={{ margin: 0 }}>
          Licensed Pharmacist: <strong>{pharmacistUser.name}</strong> ({pharmacistUser.email})
        </p>
      </div>

      {/* Metrics */}
      {overview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--mc-space-4)', marginBottom: 'var(--mc-space-6)' }}>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Pending Rx</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: overview.pendingPrescriptionsCount > 0 ? 'var(--mc-warning)' : 'var(--mc-primary)', margin: '4px 0' }}>
              {overview.pendingPrescriptionsCount}
            </div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Awaiting review</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Approved Rx</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-success)', margin: '4px 0' }}>
              {overview.approvedPrescriptionsCount}
            </div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Validated prescriptions</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Processing Orders</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-primary)', margin: '4px 0' }}>
              {overview.processingOrdersCount}
            </div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Dispensing in progress</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Ready for Dispatch</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-primary)', margin: '4px 0' }}>
              {overview.readyForDispatchOrdersCount}
            </div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Packed orders</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 'var(--mc-space-2)', borderBottom: '2px solid var(--mc-border)', marginBottom: 'var(--mc-space-6)' }}>
        <button
          type="button"
          onClick={() => handleTabChange('prescriptions')}
          style={{
            padding: 'var(--mc-space-3) var(--mc-space-5)',
            background: 'none',
            border: 'none',
            borderBottom: tab === 'prescriptions' ? '3px solid var(--mc-primary)' : '3px solid transparent',
            color: tab === 'prescriptions' ? 'var(--mc-primary)' : 'var(--mc-text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <FileText size={16} /> Prescription Reviews
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('fulfilment')}
          style={{
            padding: 'var(--mc-space-3) var(--mc-space-5)',
            background: 'none',
            border: 'none',
            borderBottom: tab === 'fulfilment' ? '3px solid var(--mc-primary)' : '3px solid transparent',
            color: tab === 'fulfilment' ? 'var(--mc-primary)' : 'var(--mc-text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Package size={16} /> Pharmacy Fulfilment
        </button>
      </div>

      {/* PRESCRIPTIONS */}
      {tab === 'prescriptions' && (
        <div>
          <div style={{ marginBottom: 'var(--mc-space-4)' }}>
            <select
              value={statusFilter || ''}
              onChange={(e) => setStatusFilter(e.target.value || null)}
              style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--mc-border)' }}
            >
              <option value="">All Prescriptions</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div style={{ overflowX: 'auto', border: '1px solid var(--mc-border)', borderRadius: 'var(--mc-radius-lg)', backgroundColor: 'var(--mc-surface)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'var(--mc-text-sm)' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--mc-surface-subtle)', borderBottom: '1px solid var(--mc-border)' }}>
                <th style={{ padding: '12px' }}>Document</th>
                <th style={{ padding: '12px' }}>Date</th>
                <th style={{ padding: '12px' }}>Status</th>
                <th style={{ padding: '12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {prescriptions.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '24px' }}>No prescriptions in queue</td></tr>
              ) : (
                prescriptions.map((rx) => (
                  <tr key={rx.id} style={{ borderBottom: '1px solid var(--mc-border-subtle)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{rx.originalFileName}</td>
                    <td style={{ padding: '12px' }}>{new Date(rx.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: '12px' }}>
                      <span className={`mc-badge ${rx.status === 'approved' ? 'mc-badge--success' : rx.status === 'rejected' ? 'mc-badge--danger' : 'mc-badge--warning'}`}>
                        {rx.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      {rx.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="button" onClick={() => handleReviewAction(rx.id, 'approve')} className="mc-btn mc-btn--primary mc-btn--sm">Approve</button>
                          <button type="button" onClick={() => handleReviewAction(rx.id, 'reject')} className="mc-btn mc-btn--secondary mc-btn--sm">Reject</button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--mc-text-muted)' }}>Recorded</span>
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

      {/* FULFILMENT */}
      {tab === 'fulfilment' && (
        <div style={{ overflowX: 'auto', border: '1px solid var(--mc-border)', borderRadius: 'var(--mc-radius-lg)', backgroundColor: 'var(--mc-surface)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'var(--mc-text-sm)' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--mc-surface-subtle)', borderBottom: '1px solid var(--mc-border)' }}>
                <th style={{ padding: '12px' }}>Order #</th>
                <th style={{ padding: '12px' }}>Customer</th>
                <th style={{ padding: '12px' }}>Items</th>
                <th style={{ padding: '12px' }}>Status</th>
                <th style={{ padding: '12px' }}>Dispensing</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: '1px solid var(--mc-border-subtle)' }}>
                  <td style={{ padding: '12px', fontFamily: 'var(--mc-font-mono)' }}>{o.orderNumber}</td>
                  <td style={{ padding: '12px' }}>{o.deliveryAddress?.fullName}</td>
                  <td style={{ padding: '12px' }}>
                    {o.items.map((it) => (
                      <div key={it.medicineId} style={{ fontSize: 'var(--mc-text-xs)' }}>
                        {it.name} x {it.quantity} {it.requiresPrescription ? '(Rx)' : ''}
                      </div>
                    ))}
                  </td>
                  <td style={{ padding: '12px' }}><span className="mc-badge mc-badge--info">{o.status}</span></td>
                  <td style={{ padding: '12px' }}>
                    {o.status === 'confirmed' && (
                      <button type="button" onClick={() => handleDispenseAction(o, 'processing')} className="mc-btn mc-btn--secondary mc-btn--sm">Start Dispensing</button>
                    )}
                    {o.status === 'processing' && (
                      <button type="button" onClick={() => handleDispenseAction(o, 'ready_for_dispatch')} className="mc-btn mc-btn--primary mc-btn--sm">Verify & Ready</button>
                    )}
                    {['ready_for_dispatch', 'shipped', 'out_for_delivery', 'delivered'].includes(o.status) && (
                      <span style={{ color: 'var(--mc-success)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={14} /> Verified
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
