import { FileUp, Phone } from 'lucide-react';

import { buildPrescriptionUploadHash } from '../../router/routes';
import { Container } from '../layout/Container';
import { Section } from '../layout/Section';

/** The closing call to action of the home page. */
export function CtaBanner() {
  return (
    <Section labelledBy="cta-title">
      <Container>
        <div className="mc-cta-banner" data-reveal>
          <div>
            <h2 className="mc-cta-banner__title" id="cta-title">
              Have a prescription? We will take it from here.
            </h2>
            <p className="mc-cta-banner__text">
              Upload a photo of your prescription. A pharmacist reviews it, and the approved
              medicines are ready for checkout.
            </p>
          </div>
          <div className="mc-cta-banner__actions">
            <a className="mc-btn mc-btn--lg mc-btn--light" href={buildPrescriptionUploadHash()}>
              <span className="mc-btn__icon" aria-hidden="true">
                <FileUp size={18} />
              </span>
              <span className="mc-btn__label">Upload prescription</span>
            </a>
            <a className="mc-btn mc-btn--lg mc-btn--outline-light" href="tel:+918000000000">
              <span className="mc-btn__icon" aria-hidden="true">
                <Phone size={18} />
              </span>
              <span className="mc-btn__label">Call a pharmacist</span>
            </a>
          </div>
        </div>
      </Container>
    </Section>
  );
}
