import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Upload } from 'lucide-react';

import { formatFileSize } from '@medicare/shared';

import { PrescriptionDocument } from '../components/prescriptions/PrescriptionDocument';
import { PrescriptionStatusBadge } from '../components/prescriptions/PrescriptionStatusBadge';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/Button';
import { useAuth } from '../auth/authContext';
import { getPrescription } from '../services/prescriptions';
import {
  buildLoginHash,
  buildPrescriptionReplacementHash,
  buildPrescriptionsHash,
} from '../router/routes';

/** Formats a date the way the rest of the storefront does. */
function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * The details of one prescription.
 *
 * The page shows the status, the review outcome and the document itself.
 * A rejected prescription can be replaced by a new upload; the earlier
 * prescription keeps its own review history.
 */
export function PrescriptionDetailsPage({ id }) {
  const { status: authStatus } = useAuth();
  const [prescription, setPrescription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const retry = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (authStatus !== 'authenticated' || !id) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);
    setError(null);

    getPrescription(id, controller.signal)
      .then((payload) => {
        setPrescription(payload.prescription);
        setIsLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The prescription could not be loaded.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [authStatus, id, reloadToken]);

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="prescription-detail-heading">
          <Container narrow>
            <ButtonLink
              variant="ghost"
              size="sm"
              href={buildPrescriptionsHash()}
              iconLeft={<ArrowLeft size={16} />}
            >
              Back to your prescriptions
            </ButtonLink>

            {authStatus === 'anonymous' ? (
              <div className="mc-account__locked">
                <p className="mc-account__locked-text">Sign in to see your prescriptions.</p>
                <ButtonLink href={buildLoginHash()}>Sign in</ButtonLink>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isLoading ? (
              <p className="mc-catalog-status" role="status">
                Loading the prescription...
              </p>
            ) : null}

            {authStatus === 'authenticated' && error ? (
              <div className="mc-state mc-state--error" role="alert">
                <h1 className="mc-state__title">The prescription could not be loaded</h1>
                <p className="mc-state__description">{error}</p>
                <div className="mc-prescriptions__actions">
                  <Button variant="primary" size="sm" onClick={retry}>
                    Try again
                  </Button>
                  <ButtonLink variant="secondary" size="sm" href={buildPrescriptionsHash()}>
                    Back to your prescriptions
                  </ButtonLink>
                </div>
              </div>
            ) : null}

            {authStatus === 'authenticated' && !isLoading && !error && prescription ? (
              <article className="mc-prescription-detail">
                <header className="mc-prescription-detail__header">
                  <div>
                    <span className="mc-eyebrow">Prescription</span>
                    <h1 className="mc-page-title" id="prescription-detail-heading">
                      {prescription.originalFileName}
                    </h1>
                  </div>
                  <PrescriptionStatusBadge status={prescription.status} />
                </header>

                <dl className="mc-account__meta">
                  <div>
                    <dt className="mc-account__meta-label">Uploaded</dt>
                    <dd className="mc-account__meta-value">{formatDate(prescription.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="mc-account__meta-label">File</dt>
                    <dd className="mc-account__meta-value">
                      {prescription.mimeType} &middot; {formatFileSize(prescription.fileSize)}
                    </dd>
                  </div>
                  <div>
                    <dt className="mc-account__meta-label">Reviewed by</dt>
                    <dd className="mc-account__meta-value">
                      {prescription.reviewedByName ?? 'Not reviewed yet'}
                    </dd>
                  </div>
                  <div>
                    <dt className="mc-account__meta-label">Reviewed on</dt>
                    <dd className="mc-account__meta-value">
                      {prescription.reviewedAt ? formatDate(prescription.reviewedAt) : '—'}
                    </dd>
                  </div>
                </dl>

                {prescription.status === 'rejected' && prescription.rejectionReason ? (
                  <div className="mc-prescription-detail__reason" role="alert">
                    <h2 className="mc-account__section-title">Why it was rejected</h2>
                    <p>{prescription.rejectionReason}</p>
                    <ButtonLink
                      href={buildPrescriptionReplacementHash(prescription.id)}
                      iconLeft={<Upload size={16} />}
                    >
                      Upload a replacement
                    </ButtonLink>
                  </div>
                ) : null}

                {prescription.status === 'pending' ? (
                  <p className="mc-prescription-detail__notice" role="status">
                    A pharmacist is going to review your prescription. The outcome appears here as
                    soon as the review is done.
                  </p>
                ) : null}

                {prescription.status === 'approved' ? (
                  <p className="mc-prescription-detail__notice" role="status">
                    Your prescription was approved by our pharmacist.
                  </p>
                ) : null}

                {prescription.reviews.length > 0 ? (
                  <section className="mc-prescription-detail__history">
                    <h2 className="mc-account__section-title">Review history</h2>
                    <ul className="mc-prescription-history">
                      {prescription.reviews.map((review) => (
                        <li key={review.reviewedAt + review.reviewedBy}>
                          <strong>{review.decision === 'approve' ? 'Approved' : 'Rejected'}</strong>{' '}
                          by {review.reviewedByName} on {formatDate(review.reviewedAt)}
                          {review.rejectionReason ? (
                            <span className="mc-prescription-history__reason">
                              {review.rejectionReason}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                <section className="mc-prescription-detail__document">
                  <h2 className="mc-account__section-title">Your document</h2>
                  <PrescriptionDocument
                    id={prescription.id}
                    mimeType={prescription.mimeType}
                    fileName={prescription.originalFileName}
                  />
                </section>

                <div className="mc-account__actions">
                  <ButtonLink
                    variant="ghost"
                    size="sm"
                    href={buildPrescriptionsHash()}
                    iconLeft={<RefreshCw size={16} />}
                  >
                    Refresh the status
                  </ButtonLink>
                </div>
              </article>
            ) : null}
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
