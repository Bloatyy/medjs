

import { AuthPromptProvider } from '../components/auth/AuthPromptProvider';
import { AuthProvider } from '../components/auth/AuthProvider';
import { CartProvider } from '../components/cart/CartProvider';
import { RouteScroll } from '../components/RouteScroll';
import { SiteFooter } from '../components/SiteFooter';
import { ToastProvider } from '../components/toast/ToastProvider';

import './tokens.css';
// Component styles shared with the React storefront (synced from
// packages/shared/design-tokens). globals.css loads after them, so a rule the
// Next.js app defines itself still wins.
import './components.css';
import './sections.css';
import './catalog.css';
import './animations.css';
import './auth.css';
import './prescriptions.css';
import './cart.css';
import './orders.css';
import './globals.css';
import './home.css';
// The shared experience layer refines the styles above, so it loads last.
import './experience.css';

export const metadata = {
  title: 'MediCare+ | Online Pharmacy & Healthcare Essentials',
  description:
    'MediCare+ — order prescription medicines, wellness products and everyday healthcare essentials from a licensed online pharmacy.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        {/* The design tokens name Inter (text) and Sora (headings). This is the
            root layout, so the font loads on every page; the lint rule below
            targets the Pages Router and does not apply here. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap"
        />
      </head>
      <body>
        <AuthProvider>
          <AuthPromptProvider>
            <CartProvider>
              <ToastProvider>
                <RouteScroll />
                {children}
                <SiteFooter />
              </ToastProvider>
            </CartProvider>
          </AuthPromptProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
