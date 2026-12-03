import { Clock3, Mail, MapPin, Phone } from 'lucide-react';

import {
  buildCatalogHash,
  buildOrdersHash,
  buildPrescriptionUploadHash,
  buildPrescriptionsHash,
} from '../../router/routes';
import { Container } from './Container';
import { Logo } from '../ui/Logo';

const FOOTER_SECTIONS = [
  {
    title: 'Shop',
    links: [
      { label: 'All medicines', href: buildCatalogHash({}) },
      { label: 'Prescription medicines', href: '#/catalog?category=prescription' },
      { label: 'Wellness & vitamins', href: '#/catalog?category=wellness' },
      { label: 'Heart & diabetes care', href: '#/catalog?category=chronic-care' },
      { label: 'Medical devices', href: '#/catalog?category=diagnostics' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { label: 'Track an order', href: buildOrdersHash() },
      { label: 'Upload a prescription', href: buildPrescriptionUploadHash() },
      { label: 'My prescriptions', href: buildPrescriptionsHash() },
      { label: 'Cart', href: '#/cart' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About MediCare+', href: '#about' },
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Testimonials', href: '#testimonials' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mc-footer" id="support">
      <Container>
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
            <a href="#/" aria-label="MediCare+ home">
              <Logo inverse />
            </a>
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
                    <a className="mc-footer__link" href={link.href}>
                      {link.label}
                    </a>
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
      </Container>
    </footer>
  );
}
