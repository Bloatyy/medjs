'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle, FileText, Upload } from 'lucide-react';
import { uploadPrescriptionClient } from '../../lib/prescriptionsClient';

export function PrescriptionUploadForm() {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to upload.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await uploadPrescriptionClient(file);
      router.push('/prescriptions');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please check the file format and size.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mc-panel" style={{ padding: 'var(--mc-space-8)' }}>
      <div style={{ marginBottom: 'var(--mc-space-6)' }}>
        <h1 className="mc-page-title">Upload Prescription</h1>
        <p className="mc-page-lead">
          Upload a clear photo or PDF scan of your valid doctor's prescription. Our licensed
          pharmacist will review and approve it shortly.
        </p>
      </div>

      {error ? (
        <div className="mc-alert mc-alert--danger" role="alert" style={{ marginBottom: 'var(--mc-space-6)', display: 'flex', gap: 'var(--mc-space-3)' }}>
          <AlertCircle size={20} aria-hidden="true" />
          <div>{error}</div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--mc-space-6)' }}>
        <div
          style={{
            border: '2px dashed var(--mc-border)',
            borderRadius: 'var(--mc-radius-lg)',
            padding: 'var(--mc-space-8)',
            textAlign: 'center',
            backgroundColor: 'var(--mc-surface)',
            cursor: 'pointer',
          }}
        >
          <input
            id="prescription-file-input"
            type="file"
            accept=".pdf,image/png,image/jpeg"
            onChange={handleFileChange}
            disabled={isSubmitting}
            style={{ display: 'none' }}
          />
          <label htmlFor="prescription-file-input" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--mc-space-3)' }}>
            <Upload size={36} color="var(--mc-primary)" />
            <div style={{ fontWeight: 600, fontSize: 'var(--mc-text-base)' }}>
              {file ? file.name : 'Choose a file or drag & drop here'}
            </div>
            <div style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>
              Accepted formats: PDF, JPEG, PNG (Max 5MB)
            </div>
          </label>
        </div>

        {file ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--mc-space-3)', padding: 'var(--mc-space-3)', backgroundColor: 'var(--mc-surface)', borderRadius: 'var(--mc-radius-md)' }}>
            <FileText size={20} color="var(--mc-primary)" />
            <span style={{ fontSize: 'var(--mc-text-sm)', flex: 1 }}>{file.name} ({(file.size / 1024).toFixed(0)} KB)</span>
            <CheckCircle size={18} color="var(--mc-success)" />
          </div>
        ) : null}

        <div style={{ display: 'flex', gap: 'var(--mc-space-4)' }}>
          <button
            type="submit"
            className="mc-btn mc-btn--primary mc-btn--lg"
            disabled={!file || isSubmitting}
            style={{ flex: 1 }}
          >
            {isSubmitting ? 'Uploading...' : 'Submit Prescription'}
          </button>
          <a href="/prescriptions" className="mc-btn mc-btn--secondary mc-btn--lg">
            Cancel
          </a>
        </div>
      </form>
    </div>
  );
}
