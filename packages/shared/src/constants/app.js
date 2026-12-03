/** Core product identity shared by every MediCare+ application. */
export const APP_NAME = 'MediCare+';
export const APP_TAGLINE = 'Your health, delivered with care';
export const APP_DESCRIPTION =
  'MediCare+ is an online pharmacy for prescription medicines, wellness products and everyday healthcare essentials.';

/** Base path every HTTP route of the Express API lives under. */
export const API_PREFIX = '/api';

/**
 * Ports the local front ends listen on.
 *
 * The React dev server, the Next.js dev server and the React preview server
 * are all addressed by the browser, so the API has to allow their origins.
 * Keeping the ports here means a changed port can never silently break the
 * local setup again.
 */
export const LOCAL_FRONTEND_PORTS = {
  /** Vite dev server of the React storefront. */
  reactDev: 5173,
  /** Next.js dev server and production server of the alternative storefront. */
  nextDev: 3000,
  /** Vite preview server that serves the production build of the React storefront. */
  reactPreview: 4173,
};

/** Origins of the local front ends, derived from the ports above. */
export const LOCAL_FRONTEND_ORIGINS = {
  reactDev: `http://localhost:${LOCAL_FRONTEND_PORTS.reactDev}`,
  nextDev: `http://localhost:${LOCAL_FRONTEND_PORTS.nextDev}`,
  reactPreview: `http://localhost:${LOCAL_FRONTEND_PORTS.reactPreview}`,
};

/**
 * The origins the API allows by default.
 *
 * Every local front end has to be listed, otherwise the browser blocks the
 * API calls and the storefront reports that the API cannot be reached.
 */
export const DEFAULT_CORS_ORIGINS = Object.values(LOCAL_FRONTEND_ORIGINS).join(',');

/** Default currency / locale used by the storefront. */
export const DEFAULT_CURRENCY = 'INR';
export const DEFAULT_LOCALE = 'en-IN';

/** Support contact placeholders — real addresses arrive with the support module. */
export const SUPPORT_CONTACT = {
  email: 'care@medicareplus.example',
  phone: '+91 80000 00000',
  hours: '24/7 pharmacist support',
};
