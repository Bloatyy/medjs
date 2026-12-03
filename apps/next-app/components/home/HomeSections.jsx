import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  FileUp,
  HeartPulse,
  Phone,
  Pill,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';

import { MedicineCard } from '../MedicineCard';
import { BENEFITS, CATEGORIES, STATS, STEPS, TESTIMONIALS } from './content';
import { CustomerReviews } from './CustomerReviews';
import { HeroArt } from './HeroArt';

/*
 * The sections of the Next.js home page. They render the same markup and
 * classes as the React storefront (apps/react-app/src/components/home), styled
 * by the shared home.css, so both storefronts look identical.
 */

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
}) {
  return (
    <div className="mc-section-heading mc-section-heading--center">
      <span className="mc-eyebrow">{eyebrow}</span>
      <h2 className="mc-section-heading__title" id={id}>
        {title}
      </h2>
      <p className="mc-section-heading__description">{description}</p>
    </div>
  );
}

export function HomeHero() {
  return (
    <section className="mc-home-hero" id="top" aria-labelledby="hero-title">
      <div className="mc-container">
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
              <Link className="mc-btn mc-btn--primary mc-btn--lg" href="/catalog">
                <span className="mc-btn__label">Shop medicines</span>
                <span className="mc-btn__icon" aria-hidden="true">
                  <ArrowRight size={18} />
                </span>
              </Link>
              <Link className="mc-btn mc-btn--secondary mc-btn--lg" href="/prescriptions/upload">
                <span className="mc-btn__icon" aria-hidden="true">
                  <FileUp size={18} />
                </span>
                <span className="mc-btn__label">Upload prescription</span>
              </Link>
            </div>

            <div className="mc-home-hero__proof mc-animate mc-animate--4">
              <span className="mc-avatar-stack" aria-hidden="true">
                {['AK', 'RS', 'MP', '+'].map((initials) => (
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
      </div>
    </section>
  );
}

export function FeatureStrip() {
  return (
    <div className="mc-container">
      <ul className="mc-feature-strip" aria-label="Why customers choose MediCare+">
        {BENEFITS.map((benefit) => {
          const Icon = benefit.icon;

          return (
            <li className="mc-feature" key={benefit.id}>
              <span className="mc-feature__icon" aria-hidden="true">
                <Icon size={24} />
              </span>
              <span>
                <h2 className="mc-feature__title">{benefit.title}</h2>
                <p className="mc-feature__text">{benefit.description}</p>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const CHECKLIST = [
  'Registered pharmacists',
  'Genuine, sealed products',
  'Prescription verification',
  'Doorstep delivery',
  'Transparent pricing',
  'Order tracking & invoices',
];

export function AboutSection() {
  return (
    <section className="mc-section" id="about" aria-labelledby="about-title">
      <div className="mc-container">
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
              <Link className="mc-btn mc-btn--primary mc-btn--md" href="/catalog">
                <span className="mc-btn__label">Explore the pharmacy</span>
                <span className="mc-btn__icon" aria-hidden="true">
                  <ArrowRight size={18} />
                </span>
              </Link>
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
      </div>
    </section>
  );
}

export function CategoryGrid() {
  return (
    <section className="mc-section" id="categories" aria-labelledby="categories-title">
      <div className="mc-container">
        <SectionHeading
          id="categories-title"
          eyebrow="Shop by category"
          title="Everything your family needs, in one place"
          description="Browse the aisles of a modern pharmacy — from everyday prescriptions to clinical-grade monitoring devices."
        />

        <div className="mc-category-grid">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;

            return (
              <article className="mc-category-card" key={category.id}>
                <span className="mc-category-card__icon">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <h3 className="mc-category-card__title">{category.title}</h3>
                <p className="mc-category-card__description">{category.description}</p>
                <Link
                  className="mc-category-card__link mc-link-arrow"
                  href={'/catalog?category=' + category.id}
                >
                  {category.hint}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FeaturedProducts({ medicines }) {
  if (medicines.length === 0) {
    return null;
  }

  return (
    <section className="mc-section mc-section--subtle" id="shop" aria-labelledby="featured-title">
      <div className="mc-container">
        <SectionHeading
          id="featured-title"
          eyebrow="Featured this week"
          title="Popular medicines our customers reorder"
          description="Pharmacist curated essentials with transparent pricing, live inventory, and direct add to cart ordering."
        />

        <div className="mc-catalog-grid">
          {medicines.map((medicine) => (
            <MedicineCard key={medicine.id} medicine={medicine} />
          ))}
        </div>

        <div style={{ textAlign: 'center', marginTop: 'var(--mc-space-10)' }}>
          <Link className="mc-btn mc-btn--primary mc-btn--lg" href="/catalog">
            <span className="mc-btn__label">Browse full catalogue</span>
            <span className="mc-btn__icon" aria-hidden="true">
              <ArrowRight size={18} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function StatsBand() {
  return (
    <section className="mc-stats-band" aria-label="MediCare+ in numbers">
      <div className="mc-container">
        <ul className="mc-stats-band__grid">
          {STATS.map((stat) => (
            <li className="mc-stats-band__item" key={stat.id}>
              <p className="mc-stats-band__value">{stat.value}</p>
              <p className="mc-stats-band__label">{stat.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section
      className="mc-section mc-section--subtle"
      id="how-it-works"
      aria-labelledby="how-it-works-title"
    >
      <div className="mc-container">
        <SectionHeading
          id="how-it-works-title"
          eyebrow="How it works"
          title="Three steps from your screen to your doorstep"
          description="Browse freely, check out in minutes, and let our pharmacists take care of the rest."
        />

        <ol className="mc-process">
          {STEPS.map((step, index) => {
            const Icon = step.icon;

            return (
              <li className="mc-process__step" key={step.id}>
                <span className="mc-process__marker" aria-hidden="true">
                  <Icon size={30} />
                  <span className="mc-process__number">{index + 1}</span>
                </span>
                <h3 className="mc-process__title">{step.title}</h3>
                <p className="mc-process__text">{step.description}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export function Testimonials() {
  return (
    <section className="mc-section" id="testimonials" aria-labelledby="testimonials-title">
      <div className="mc-container">
        <SectionHeading
          id="testimonials-title"
          eyebrow="Testimonials"
          title="What our customers say"
          description="Care that shows up in the small details, from the first search to the doorstep."
        />

        {/* Real reviews replace these samples as they come in. */}
        <CustomerReviews samples={TESTIMONIALS} />
      </div>
    </section>
  );
}

export function CtaBanner() {
  return (
    <section className="mc-section" aria-labelledby="cta-title">
      <div className="mc-container">
        <div className="mc-cta-banner">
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
            <Link className="mc-btn mc-btn--lg mc-btn--light" href="/prescriptions/upload">
              <span className="mc-btn__icon" aria-hidden="true">
                <FileUp size={18} />
              </span>
              <span className="mc-btn__label">Upload prescription</span>
            </Link>
            <a className="mc-btn mc-btn--lg mc-btn--outline-light" href="tel:+918000000000">
              <span className="mc-btn__icon" aria-hidden="true">
                <Phone size={18} />
              </span>
              <span className="mc-btn__label">Call a pharmacist</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
