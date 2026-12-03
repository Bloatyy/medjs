import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  FileUp,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';

import { buildCatalogHash, buildPrescriptionUploadHash } from '../../router/routes';
import { Container } from '../layout/Container';
import { ButtonLink } from '../ui/Button';
import { HeroArt } from './HeroArt';

/** Initials for the "trusted by" avatar stack (decorative). */
const AVATARS = ['AK', 'RS', 'MP', '+'];

/**
 * The home hero: copy and calls to action on the left, the brand disc with
 * the medicine artwork and floating info cards on the right.
 */
export function Hero() {
  return (
    <section className="mc-home-hero" id="top" aria-labelledby="hero-title">
      <Container>
        <div className="mc-home-hero__grid">
          <div>
            <span className="mc-kicker mc-animate">
              <span className="mc-kicker__icon" aria-hidden="true">
                <ShieldCheck size={14} />
              </span>
              Licensed online pharmacy
            </span>

            <h1 id="hero-title" className="mc-home-hero__title mc-animate mc-animate--1">
              Your health, <span className="mc-text-accent">delivered with care</span>
            </h1>

            <p className="mc-home-hero__lead mc-animate mc-animate--2">
              Prescription medicines, wellness essentials and everyday healthcare products —
              dispensed by licensed pharmacists and delivered to your door.
            </p>

            <div className="mc-home-hero__actions mc-animate mc-animate--3">
              <ButtonLink
                href={buildCatalogHash({})}
                size="lg"
                iconRight={<ArrowRight size={18} />}
              >
                Shop medicines
              </ButtonLink>
              <ButtonLink
                href={buildPrescriptionUploadHash()}
                variant="secondary"
                size="lg"
                iconLeft={<FileUp size={18} />}
              >
                Upload prescription
              </ButtonLink>
            </div>

            <div className="mc-home-hero__proof mc-animate mc-animate--4">
              <span className="mc-avatar-stack" aria-hidden="true">
                {AVATARS.map((initials) => (
                  <span className="mc-avatar-stack__item" key={initials}>
                    {initials}
                  </span>
                ))}
              </span>
              <p className="mc-home-hero__proof-text">
                <strong>
                  <Star size={15} aria-hidden="true" /> 4.9/5 customer rating
                </strong>
                Trusted by families for their everyday medicines
              </p>
            </div>
          </div>

          <div className="mc-home-hero__visual mc-animate mc-animate--3" aria-hidden="true">
            <span className="mc-home-hero__ring" />
            <span className="mc-home-hero__disc" />
            <span className="mc-home-hero__art">
              <HeroArt />
            </span>

            <span className="mc-float-card mc-float-card--one">
              <span className="mc-float-card__icon">
                <Stethoscope size={20} />
              </span>
              <span>
                <span className="mc-float-card__title">Pharmacist checked</span>
                <span className="mc-float-card__text">Every prescription order</span>
              </span>
            </span>

            <span className="mc-float-card mc-float-card--two">
              <span className="mc-float-card__icon">
                <Clock3 size={20} />
              </span>
              <span>
                <span className="mc-float-card__title">Fast delivery</span>
                <span className="mc-float-card__text">Free on every order</span>
              </span>
            </span>

            <span className="mc-float-card mc-float-card--three">
              <span className="mc-float-card__icon">
                <BadgeCheck size={20} />
              </span>
              <span>
                <span className="mc-float-card__title">100% genuine</span>
                <span className="mc-float-card__text">Verified supply chain</span>
              </span>
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}
