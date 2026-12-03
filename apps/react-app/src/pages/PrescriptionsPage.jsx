import { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';

import { PRESCRIPTION_PAGINATION } from '@medicare/shared';

import { PrescriptionCard } from '../components/prescriptions/PrescriptionCard';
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
import { listMyPrescriptions } from '../services/prescriptions';
import {
  buildLoginHash,
  buildPrescriptionDetailHash,
  buildPrescriptionUploadHash,
} from '../router/routes';

/**
 * The prescription history of the signed-in customer.
 *
 * The page is protected: an anonymous visitor is offered the sign-in page
 * instead of the history. The data itself always comes from the API, which
 * decides what the caller may see.
 */
export function PrescriptionsPage() {
  const { status: authStatus } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(PRESCRIPTION_PAGINATION.DEFAULT_PAGE);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (authStatus !== 'authenticated') {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);
    setError(null);

    listMyPrescriptions({ page, limit: PRESCRIPTION_PAGINATION.DEFAULT_LIMIT }, controller.signal)
      .then((payload) => {
        setPrescriptions(payload.prescriptions);
        setTotalPages(Math.max(payload.pagination.totalPages, 1));
        setIsLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The prescriptions could not be loaded.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [authStatus, page, reloadToken]);

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="prescriptions-heading">
          <Container>
            <span className="mc-eyebrow">Your prescriptions</span>
            <h1 className="mc-page-title" id="prescriptions-heading">
              Prescriptions and their reviews
            </h1>
            <p className="mc-page-lead">
              Every prescription you upload is reviewed by a pharmacist. The outcome and the reason
              of a rejection appear here as soon as the review is done.
            </p>

            {authStatus === 'loading' ? (
              <p className="mc-catalog-status" role="status">
                Checking your session...
              </p>
            ) : null}

            {authStatus === 'anonymous' ? (
              <div className="mc-account__locked">
                <p className="mc-account__locked-text">
                  Sign in to see your prescriptions and their review outcomes.
                </p>
                <ButtonLink href={buildLoginHash()}>Sign in</ButtonLink>
              </div>
            ) : null}

            {authStatus === 'authenticated' ? (
              <>
                <div className="mc-prescriptions__toolbar">
                  <ButtonLink href={buildPrescriptionUploadHash()} iconLeft={<Upload size={16} />}>
                    Upload a prescription
                  </ButtonLink>
                </div>

                {isLoading ? <PrescriptionListSkeleton /> : null}

                {!isLoading && error ? (
                  <PrescriptionErrorState message={error} onRetry={load} />
                ) : null}

                {!isLoading && !error && prescriptions.length === 0 ? (
                  <PrescriptionEmptyState
                    action={
                      <ButtonLink
                        href={buildPrescriptionUploadHash()}
                        iconLeft={<Upload size={16} />}
                      >
                        Upload a prescription
                      </ButtonLink>
                    }
                  />
                ) : null}

                {!isLoading && !error && prescriptions.length > 0 ? (
                  <div className="mc-prescription-list">
                    {prescriptions.map((prescription) => (
                      <PrescriptionCard
                        key={prescription.id}
                        prescription={prescription}
                        detailHash={buildPrescriptionDetailHash(prescription.id)}
                      />
                    ))}
                  </div>
                ) : null}

                {!isLoading && !error && totalPages > 1 ? (
                  <nav className="mc-pagination" aria-label="Prescription pages">
                    <button
                      className="mc-pagination__page"
                      type="button"
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      disabled={page <= 1}
                    >
                      Previous
                    </button>
                    <span className="mc-pagination__pages">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      className="mc-pagination__page"
                      type="button"
                      onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                      disabled={page >= totalPages}
                    >
                      Next
                    </button>
                  </nav>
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
