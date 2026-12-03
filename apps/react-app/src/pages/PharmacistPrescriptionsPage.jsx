import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, FileText } from 'lucide-react';

import {
  PRESCRIPTION_PAGINATION,
  PRESCRIPTION_STATUSES,
  canReviewPrescriptions,
} from '@medicare/shared';

import { PrescriptionStatusBadge } from '../components/prescriptions/PrescriptionStatusBadge';
import {
  PrescriptionEmptyState,
  PrescriptionErrorState,
  PrescriptionListSkeleton,
} from '../components/prescriptions/PrescriptionStates';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { ButtonLink } from '../components/ui/Button';
import { useAuth } from '../auth/authContext';
import { listPrescriptionQueue } from '../services/prescriptions';
import { buildPharmacistPrescriptionDetailHash } from '../router/routes';

/** Filters of the review queue. */
const STATUS_FILTERS = [
  { label: 'All', value: null },
  { label: 'Awaiting review', value: PRESCRIPTION_STATUSES.PENDING },
  { label: 'Approved', value: PRESCRIPTION_STATUSES.APPROVED },
  { label: 'Rejected', value: PRESCRIPTION_STATUSES.REJECTED },
];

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
  }).format(date);
}

/**
 * The review queue of the pharmacist.
 *
 * The queue shows the prescriptions of every customer together with the
 * details a pharmacist needs, and it never exposes the private storage
 * identifier of a document.
 */
export function PharmacistPrescriptionsPage() {
  const { status: authStatus, user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [statusFilter, setStatusFilter] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const retry = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const isReviewer = user !== null && canReviewPrescriptions(user.role);

  useEffect(() => {
    if (authStatus !== 'authenticated' || !isReviewer) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);
    setError(null);

    listPrescriptionQueue(
      { status: statusFilter, limit: PRESCRIPTION_PAGINATION.DEFAULT_LIMIT },
      controller.signal,
    )
      .then((payload) => {
        setPrescriptions(payload.prescriptions);
        setPendingCount(payload.pendingCount);
        setIsLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The review queue could not be loaded.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [authStatus, isReviewer, statusFilter, reloadToken]);

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="queue-heading">
          <Container>
            <span className="mc-eyebrow">Pharmacist review</span>
            <h1 className="mc-page-title" id="queue-heading">
              Prescription review queue
            </h1>
            <p className="mc-page-lead">
              Every upload is reviewed by a pharmacist before any prescription medicine is
              dispensed. {pendingCount} prescription
              {pendingCount === 1 ? '' : 's'} waiting for a review.
            </p>

            {authStatus === 'authenticated' && !isReviewer ? (
              <div className="mc-state mc-state--error" role="alert">
                <h2 className="mc-state__title">This area is for pharmacists</h2>
                <p className="mc-state__description">
                  Your account does not have permission to open the review queue.
                </p>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isReviewer ? (
              <>
                <div className="mc-catalog-chips" role="group" aria-label="Filter the queue">
                  {STATUS_FILTERS.map((filter) => (
                    <button
                      key={filter.label}
                      type="button"
                      className={
                        'mc-catalog-chip' +
                        (statusFilter === filter.value ? ' mc-catalog-chip--active' : '')
                      }
                      aria-pressed={statusFilter === filter.value}
                      onClick={() => setStatusFilter(filter.value)}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>

                {isLoading ? <PrescriptionListSkeleton /> : null}

                {!isLoading && error ? (
                  <PrescriptionErrorState message={error} onRetry={retry} />
                ) : null}

                {!isLoading && !error && prescriptions.length === 0 ? (
                  <PrescriptionEmptyState />
                ) : null}

                {!isLoading && !error && prescriptions.length > 0 ? (
                  <div className="mc-prescription-list">
                    {prescriptions.map((prescription) => (
                      <article className="mc-prescription-card" key={prescription.id}>
                        <div className="mc-prescription-card__icon" aria-hidden="true">
                          <FileText size={20} />
                        </div>

                        <div className="mc-prescription-card__body">
                          <div className="mc-prescription-card__head">
                            <h3 className="mc-prescription-card__title">
                              {prescription.originalFileName}
                            </h3>
                            <PrescriptionStatusBadge status={prescription.status} />
                          </div>

                          <p className="mc-prescription-card__meta">
                            <span>
                              <CalendarDays size={14} aria-hidden="true" /> Submitted{' '}
                              {formatDate(prescription.createdAt)}
                            </span>
                            <span>{prescription.customer.name}</span>
                            <span>{prescription.customer.email}</span>
                          </p>

                          {prescription.status === 'rejected' && prescription.rejectionReason ? (
                            <p className="mc-prescription-card__reason">
                              <strong>Reason:</strong> {prescription.rejectionReason}
                            </p>
                          ) : null}
                        </div>

                        <div className="mc-prescription-card__actions">
                          <ButtonLink
                            variant="secondary"
                            size="sm"
                            href={buildPharmacistPrescriptionDetailHash(prescription.id)}
                          >
                            Review
                          </ButtonLink>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
