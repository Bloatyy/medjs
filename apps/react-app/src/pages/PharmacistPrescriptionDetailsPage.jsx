import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';

import { PRESCRIPTION_REJECTION_REASON_MIN_LENGTH, canReviewPrescriptions } from '@medicare/shared';

import { PrescriptionDocument } from '../components/prescriptions/PrescriptionDocument';
import { PrescriptionStatusBadge } from '../components/prescriptions/PrescriptionStatusBadge';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/Button';
import { useAuth } from '../auth/authContext';
import { getPrescription, reviewPrescription } from '../services/prescriptions';
import { buildPharmacistPrescriptionsHash } from '../router/routes';

/**
 * The review screen of one prescription.
 *
 * The decision is always persisted by the API: the buttons only ask the
 * server to record the decision, they never change the state on their own.
 */
export function PharmacistPrescriptionDetailsPage({ id }) {
  const { status: authStatus, user } = useAuth();
  const [prescription, setPrescription] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const isReviewer = user !== null && canReviewPrescriptions(user.role);

  const retry = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (authStatus !== 'authenticated' || !id || !isReviewer) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);
    setFormError(null);

    getPrescription(id, controller.signal)
      .then((payload) => {
        setPrescription(payload.prescription);
        setIsLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setFormError(
          cause instanceof Error ? cause.message : 'The prescription could not be loaded.',
        );
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [authStatus, id, isReviewer, reloadToken]);

  const submitDecision = async (decision) => {
    if (!prescription || isSaving) {
      return;
    }

    setFormError(null);
    setNotice(null);
    setReasonError(null);

    if (
      decision === 'reject' &&
      rejectionReason.trim().length < PRESCRIPTION_REJECTION_REASON_MIN_LENGTH
    ) {
      setReasonError(
        'Please write at least ' +
          PRESCRIPTION_REJECTION_REASON_MIN_LENGTH +
          ' characters so the customer knows what to change.',
      );
      return;
    }

    setIsSaving(true);

    try {
      const updated = await reviewPrescription(prescription.id, {
        decision,
        ...(decision === 'reject' ? { rejectionReason: rejectionReason.trim() } : {}),
      });

      setPrescription(updated);
      setNotice(
        decision === 'approve'
          ? 'The prescription was approved.'
          : 'The prescription was rejected and the customer can see the reason.',
      );
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The decision could not be saved.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReject = (event) => {
    event.preventDefault();
    void submitDecision('reject');
  };

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="review-heading">
          <Container narrow>
            <ButtonLink
              variant="ghost"
              size="sm"
              href={buildPharmacistPrescriptionsHash()}
              iconLeft={<ArrowLeft size={16} />}
            >
              Back to the review queue
            </ButtonLink>

            {authStatus === 'authenticated' && !isReviewer ? (
              <div className="mc-state mc-state--error" role="alert">
                <h1 className="mc-state__title">This area is for pharmacists</h1>
                <p className="mc-state__description">
                  Your account does not have permission to review prescriptions.
                </p>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isReviewer && isLoading ? (
              <p className="mc-catalog-status" role="status">
                Loading the prescription...
              </p>
            ) : null}

            {authStatus === 'authenticated' && isReviewer && formError && !prescription ? (
              <div className="mc-state mc-state--error" role="alert">
                <h1 className="mc-state__title">The prescription could not be loaded</h1>
                <p className="mc-state__description">{formError}</p>
                <div className="mc-prescriptions__actions">
                  <Button variant="primary" size="sm" onClick={retry}>
                    Try again
                  </Button>
                  <ButtonLink
                    variant="secondary"
                    size="sm"
                    href={buildPharmacistPrescriptionsHash()}
                  >
                    Back to the review queue
                  </ButtonLink>
                </div>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isReviewer && prescription ? (
              <article className="mc-prescription-detail">
                <header className="mc-prescription-detail__header">
                  <div>
                    <span className="mc-eyebrow">Prescription review</span>
                    <h1 className="mc-page-title" id="review-heading">
                      {prescription.originalFileName}
                    </h1>
                  </div>
                  <PrescriptionStatusBadge status={prescription.status} />
                </header>

                {formError ? (
                  <p className="mc-alert mc-alert--error" role="alert">
                    {formError}
                  </p>
                ) : null}

                {notice ? (
                  <p className="mc-alert mc-alert--success" role="status">
                    {notice}
                  </p>
                ) : null}

                <PrescriptionDocument
                  id={prescription.id}
                  mimeType={prescription.mimeType}
                  fileName={prescription.originalFileName}
                />

                {prescription.status === 'pending' ? (
                  <section className="mc-review-panel">
                    <h2 className="mc-account__section-title">Your decision</h2>

                    <div className="mc-review-panel__actions">
                      <Button
                        variant="primary"
                        disabled={isSaving}
                        onClick={() => void submitDecision('approve')}
                        iconLeft={<Check size={16} />}
                      >
                        {isSaving ? 'Saving...' : 'Approve prescription'}
                      </Button>
                    </div>

                    <form className="mc-form" onSubmit={handleReject} noValidate>
                      <div className="mc-form-field">
                        <label className="mc-form-field__label" htmlFor="rejection-reason">
                          Reason for a rejection
                        </label>
                        <textarea
                          id="rejection-reason"
                          className="mc-textarea"
                          rows={4}
                          value={rejectionReason}
                          onChange={(event) => setRejectionReason(event.target.value)}
                          disabled={isSaving}
                          placeholder="Tell the customer what is missing or unclear."
                        />
                        <span className="mc-form-field__hint">
                          The customer sees this reason and can upload a replacement.
                        </span>
                        {reasonError ? (
                          <span className="mc-form-field__error" role="alert">
                            {reasonError}
                          </span>
                        ) : null}
                      </div>

                      <Button
                        type="submit"
                        variant="secondary"
                        disabled={isSaving}
                        iconLeft={<X size={16} />}
                      >
                        {isSaving ? 'Saving...' : 'Reject prescription'}
                      </Button>
                    </form>
                  </section>
                ) : (
                  <div className="mc-review-panel">
                    <h2 className="mc-account__section-title">The review is done</h2>
                    <p className="mc-form-note">
                      This prescription was already reviewed. The decision cannot be changed.
                    </p>
                    <ButtonLink
                      variant="secondary"
                      size="sm"
                      href={buildPharmacistPrescriptionsHash()}
                    >
                      Back to the review queue
                    </ButtonLink>
                  </div>
                )}
              </article>
            ) : null}
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
