'use client';

import { FileText, Plus, AlertCircle, Clock, CheckCircle2, XCircle } from 'lucide-react';

function getStatusBadge(status) {
  switch (status) {
    case 'approved':
      return (
        <span className="mc-badge mc-badge--success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <CheckCircle2 size={14} /> Approved
        </span>
      );
    case 'rejected':
      return (
        <span className="mc-badge mc-badge--danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <XCircle size={14} /> Rejected
        </span>
      );
    case 'pending':
    default:
      return (
        <span className="mc-badge mc-badge--warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Clock size={14} /> Pending Review
        </span>
      );
  }
}

export function PrescriptionListView({ initialData }) {
  const items = initialData?.prescriptions ?? [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--mc-space-6)', flexWrap: 'wrap', gap: 'var(--mc-space-4)' }}>
        <div>
          <h1 className="mc-page-title">My Prescriptions</h1>
          <p className="mc-page-lead" style={{ margin: 0 }}>
            Manage and track the status of your uploaded medical prescriptions.
          </p>
        </div>
        <a href="/prescriptions/upload" className="mc-btn mc-btn--primary">
          <Plus size={16} aria-hidden="true" />
          Upload New Prescription
        </a>
      </div>

      {items.length === 0 ? (
        <div className="mc-panel" style={{ padding: 'var(--mc-space-12)', textAlign: 'center' }}>
          <FileText size={48} style={{ color: 'var(--mc-text-muted)', marginBottom: 'var(--mc-space-4)' }} />
          <h3>No prescriptions uploaded yet</h3>
          <p style={{ color: 'var(--mc-text-muted)', maxWidth: '420px', margin: 'var(--mc-space-2) auto var(--mc-space-6)' }}>
            Upload a prescription to purchase prescription-required medicines from the catalogue.
          </p>
          <a href="/prescriptions/upload" className="mc-btn mc-btn--primary">
            Upload Prescription
          </a>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--mc-space-4)' }}>
          {items.map((rx) => (
            <div
              key={rx.id}
              className="mc-panel"
              style={{
                padding: 'var(--mc-space-5)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 'var(--mc-space-4)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--mc-space-4)' }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--mc-radius-md)',
                    backgroundColor: 'var(--mc-primary-soft)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--mc-primary)',
                  }}
                >
                  <FileText size={22} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--mc-text-base)' }}>
                    {rx.originalFileName}
                  </div>
                  <div style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', display: 'flex', gap: 'var(--mc-space-3)' }}>
                    <span>Uploaded: {new Date(rx.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{(rx.fileSize / 1024).toFixed(0)} KB</span>
                  </div>
                  {rx.rejectionReason ? (
                    <div style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-danger)', marginTop: 'var(--mc-space-1)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertCircle size={12} /> Reason: {rx.rejectionReason}
                    </div>
                  ) : null}
                </div>
              </div>

              <div>{getStatusBadge(rx.status)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
