import Link from 'next/link';
import { Clock3, Mail, MapPin, Phone } from 'lucide-react';

import { LogoContent } from './Logo';

const FOOTER_SECTIONS = [
  {
    title: 'Shop',
    links: [
      { label: 'All medicines', href: '/catalog' },
      { label: 'Prescription medicines', href: '/catalog?category=prescription' },
      { label: 'Wellness & vitamins', href: '/catalog?category=wellness' },
      { label: 'Heart & diabetes care', href: '/catalog?category=chronic-care' },
      { label: 'Medical devices', href: '/catalog?category=diagnostics' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { label: 'Track an order', href: '/orders' },
      { label: 'Upload a prescription', href: '/prescriptions/upload' },
      { label: 'My prescriptions', href: '/prescriptions' },
      { label: 'Cart', href: '/cart' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About MediCare+', href: '/#about' },
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'Testimonials', href: '/#testimonials' },
    ],
  },
];

/**
 * The site footer. It mirrors apps/react-app/src/components/layout/Footer.jsx
 * and is rendered once by the root layout, so every page has it.
 */
export function SiteFooter() {
  return (
    <footer className="mc-footer" id="support">
      <div className="mc-container">
        <ul className="mc-footer__contact-strip" aria-label="Contact MediCare+">
          <li>
            <a className="mc-footer__contact-card" href="tel:+918000000000">
              <span className="mc-footer__contact-icon" aria-hidden="true">
                <Phone size={20} />
              </span>
              <span>
                <span className="mc-footer__contact-label">Call a pharmacist</span>
                <span className="mc-footer__contact-value">+91 80000 00000</span>
              </span>
            </a>
          </li>
          <li>
            <a className="mc-footer__contact-card" href="mailto:care@medicareplus.example">
              <span className="mc-footer__contact-icon" aria-hidden="true">
                <Mail size={20} />
              </span>
              <span>
                <span className="mc-footer__contact-label">Email support</span>
                <span className="mc-footer__contact-value">care@medicareplus.example</span>
              </span>
            </a>
          </li>
          <li>
            <span className="mc-footer__contact-card">
              <span className="mc-footer__contact-icon" aria-hidden="true">
                <Clock3 size={20} />
              </span>
              <span>
                <span className="mc-footer__contact-label">Pharmacist support</span>
                <span className="mc-footer__contact-value">Open 24/7</span>
              </span>
            </span>
          </li>
        </ul>

        <div className="mc-footer__grid">
          <div>
            <Link href="/" aria-label="MediCare+ home" className="mc-logo mc-logo--inverse">
              <LogoContent />
            </Link>
            <p className="mc-footer__tagline">
              A licensed online pharmacy delivering prescription medicines and everyday healthcare
              essentials with genuine products and pharmacist support.
            </p>
            <p className="mc-footer__contact">
              <MapPin size={15} aria-hidden="true" />
              Bengaluru, India
            </p>
          </div>

          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="mc-footer__title">{section.title}</h2>
              <ul className="mc-footer__list">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link className="mc-footer__link" href={link.href}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mc-footer__bottom">
          <span>© {new Date().getFullYear()} MediCare+. All rights reserved.</span>
          <span>Medicines are dispensed only against a valid prescription where required.</span>
        </div>
      </div>
    </footer>
  );
}
