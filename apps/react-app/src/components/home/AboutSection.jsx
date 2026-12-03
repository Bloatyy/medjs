import { ArrowRight, CheckCircle2, HeartPulse, Phone, Pill, Stethoscope } from 'lucide-react';

import { buildCatalogHash } from '../../router/routes';
import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { ButtonLink } from '../ui/Button';

const CHECKLIST = [
  'Registered pharmacists',
  'Genuine, sealed products',
  'Prescription verification',
  'Doorstep delivery',
  'Transparent pricing',
  'Order tracking & invoices',
];

/** The "about us" block: an illustrated collage beside the pharmacy story. */
export function AboutSection() {
  return (
    <Section id="about" labelledBy="about-title">
      <Container>
        <div className="mc-about">
          <div className="mc-about__media" aria-hidden="true">
            <span className="mc-about__panel mc-about__panel--main">
              <Stethoscope size={120} strokeWidth={1.25} />
            </span>
            <span className="mc-about__panel mc-about__panel--soft">
              <Pill size={64} strokeWidth={1.5} />
            </span>
            <span className="mc-about__panel mc-about__panel--accent">
              <HeartPulse size={64} strokeWidth={1.5} />
            </span>
            <span className="mc-about__badge">
              <span className="mc-about__badge-value">24/7</span>
              <span className="mc-about__badge-label">
                Pharmacist
                <br />
                support
              </span>
            </span>
          </div>

          <div>
            <span className="mc-eyebrow">About MediCare+</span>
            <h2 className="mc-about__title" id="about-title">
              A neighbourhood pharmacy, <span className="mc-text-accent">reimagined online</span>
            </h2>
            <p className="mc-about__text">
              We combine the care of a local chemist with the convenience of online ordering. Every
              medicine comes from a verified supply chain, and every prescription is reviewed by a
              qualified pharmacist before it leaves the shelf.
            </p>

            <ul className="mc-checklist">
              {CHECKLIST.map((item) => (
                <li className="mc-checklist__item" key={item}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mc-about__footer">
              <ButtonLink href={buildCatalogHash({})} iconRight={<ArrowRight size={18} />}>
                Explore the pharmacy
              </ButtonLink>
              <a className="mc-call-block" href="tel:+918000000000">
                <span className="mc-call-block__icon" aria-hidden="true">
                  <Phone size={20} />
                </span>
                <span>
                  <span className="mc-call-block__label">Talk to a pharmacist</span>
                  <span className="mc-call-block__value">+91 80000 00000</span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
