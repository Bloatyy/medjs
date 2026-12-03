import { catalogQueryToString, parseCatalogQuery, USER_ROLES } from '@medicare/shared';

export const ROUTE_PATHS = {
  home: '/',
  catalog: '/catalog',
  medicine: '/medicine/',
  login: '/login',
  register: '/register',
  account: '/account',
  prescriptions: '/prescriptions',
  prescriptionUpload: '/prescriptions/upload',
  prescriptionDetail: '/prescriptions/',
  pharmacistPrescriptions: '/pharmacist/prescriptions',
  pharmacistPrescriptionDetail: '/pharmacist/prescriptions/',
  cart: '/cart',
  checkout: '/checkout',
  order: '/order/',
  orders: '/orders',
  orderDetail: '/orders/',
  admin: '/admin',
};

/** Builds the hash of the catalogue route for a set of filters. */
export function buildCatalogHash(query) {
  return '#' + ROUTE_PATHS.catalog + catalogQueryToString(query);
}

/** Builds the hash of the medicine detail route. */
export function buildMedicineHash(slug) {
  return '#' + ROUTE_PATHS.medicine + encodeURIComponent(slug);
}

/** Builds the hash of the home route. */
export function buildHomeHash() {
  return '#' + ROUTE_PATHS.home;
}

/**
 * Accepts a return location only when it is a route of this storefront.
 *
 * "#/..." is the only shape a storefront route has; anything else (a full
 * URL, "//host", a javascript: link) is dropped so the sign-in page can never
 * be used to send a visitor to another site.
 */
export function sanitizeReturnHash(value) {
  if (!value || !value.startsWith('#/') || value.startsWith('#//')) {
    return null;
  }

  return value;
}

function withReturnHash(base, next) {
  const safe = sanitizeReturnHash(next);
  return safe ? base + '?next=' + encodeURIComponent(safe) : base;
}

/**
 * Builds the hash of the sign-in route.
 *
 * `next` is the storefront route to return to after signing in, for example
 * the medicine the visitor wanted to add to the cart.
 */
export function buildLoginHash(next) {
  return withReturnHash('#' + ROUTE_PATHS.login, next);
}

/** Builds the hash of the registration route, with an optional return route. */
export function buildRegisterHash(next) {
  return withReturnHash('#' + ROUTE_PATHS.register, next);
}

/** Reads the validated "next" return route from the current location. */
export function readReturnHash(rawHash) {
  const separator = rawHash.indexOf('?');

  if (separator === -1) {
    return null;
  }

  return sanitizeReturnHash(new URLSearchParams(rawHash.slice(separator + 1)).get('next'));
}

/** Builds the hash of the account route. */
export function buildAccountHash() {
  return '#' + ROUTE_PATHS.account;
}

/** Builds the hash of the prescription history route. */
export function buildPrescriptionsHash() {
  return '#' + ROUTE_PATHS.prescriptions;
}

/** Builds the hash of the prescription upload route. */
export function buildPrescriptionUploadHash() {
  return '#' + ROUTE_PATHS.prescriptionUpload;
}

/** Builds the hash of the upload route that replaces a prescription. */
export function buildPrescriptionReplacementHash(id) {
  return '#' + ROUTE_PATHS.prescriptionUpload + '?replaces=' + encodeURIComponent(id);
}

/** Builds the hash of the prescription detail route. */
export function buildPrescriptionDetailHash(id) {
  return '#' + ROUTE_PATHS.prescriptionDetail + encodeURIComponent(id);
}

/** Builds the hash of the prescription review queue. */
export function buildPharmacistPrescriptionsHash() {
  return '#' + ROUTE_PATHS.pharmacistPrescriptions;
}

/** Builds the hash of the prescription review detail route. */
export function buildPharmacistPrescriptionDetailHash(id) {
  return '#' + ROUTE_PATHS.pharmacistPrescriptionDetail + encodeURIComponent(id);
}

/** Builds the hash of the administrator dashboard. */
export function buildAdminDashboardHash() {
  return '#' + ROUTE_PATHS.admin;
}

/** Builds the hash of the cart of the customer. */
export function buildCartHash() {
  return '#' + ROUTE_PATHS.cart;
}

/** Builds the hash of the checkout. */
export function buildCheckoutHash() {
  return '#' + ROUTE_PATHS.checkout;
}

/** Builds the hash of the confirmation of an order. */
export function buildOrderHash(orderNumber) {
  return '#' + ROUTE_PATHS.order + encodeURIComponent(orderNumber);
}

/** Builds the hash of the customer orders list. */
export function buildOrdersHash() {
  return '#' + ROUTE_PATHS.orders;
}

/** Builds the hash of the customer order details and tracking. */
export function buildOrderDetailHash(orderNumber) {
  return '#' + ROUTE_PATHS.orderDetail + encodeURIComponent(orderNumber);
}

/**
 * Builds the landing page of a signed-in account.
 *
 * The redirect only decides where the browser goes next; it is never an
 * authorization. Every protected page and every protected API route checks
 * the role of the session on the server again.
 */
export function buildRoleHomeHash(role) {
  if (role === USER_ROLES.ADMIN) {
    return buildAdminDashboardHash();
  }

  if (role === USER_ROLES.PHARMACIST) {
    return buildPharmacistPrescriptionsHash();
  }

  return buildAccountHash();
}

function searchParamsToRecord(queryString) {
  const record = {};
  const params = new URLSearchParams(queryString);

  params.forEach((value, key) => {
    record[key] = value;
  });

  return record;
}

/**
 * Parses a location hash into a route.
 *
 * The storefront uses hash routing, which matches the anchor based
 * navigation of the Module 1 design and keeps the app deployable as static
 * files without any server rewrite rules.
 */
export function parseHash(rawHash) {
  const hash = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  const separator = hash.indexOf('?');
  const pathPart = separator === -1 ? hash : hash.slice(0, separator);
  const queryPart = separator === -1 ? '' : hash.slice(separator + 1);
  const path =
    pathPart === '' ? ROUTE_PATHS.home : pathPart.startsWith('/') ? pathPart : '/' + pathPart;

  if (path === ROUTE_PATHS.catalog) {
    return {
      name: 'catalog',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(searchParamsToRecord(queryPart)),
      hash: rawHash,
    };
  }

  if (path.startsWith(ROUTE_PATHS.medicine)) {
    const rawSlug = path.slice(ROUTE_PATHS.medicine.length);

    return {
      name: 'medicine',
      path,
      slug: rawSlug === '' ? null : decodeURIComponent(rawSlug),
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.login) {
    return {
      name: 'login',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.register) {
    return {
      name: 'register',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.account) {
    return {
      name: 'account',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.prescriptions) {
    return {
      name: 'prescriptions',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.prescriptionUpload) {
    return {
      name: 'prescription-upload',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      replaces: searchParamsToRecord(queryPart).replaces ?? null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path.startsWith(ROUTE_PATHS.prescriptionDetail)) {
    const rawId = path.slice(ROUTE_PATHS.prescriptionDetail.length);

    return {
      name: 'prescription-detail',
      path,
      slug: null,
      id: rawId === '' ? null : decodeURIComponent(rawId),
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.pharmacistPrescriptions) {
    return {
      name: 'pharmacist-prescriptions',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.admin) {
    return {
      name: 'admin',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path.startsWith(ROUTE_PATHS.pharmacistPrescriptionDetail)) {
    const rawId = path.slice(ROUTE_PATHS.pharmacistPrescriptionDetail.length);

    return {
      name: 'pharmacist-prescription-detail',
      path,
      slug: null,
      id: rawId === '' ? null : decodeURIComponent(rawId),
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.cart) {
    return {
      name: 'cart',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.checkout) {
    return {
      name: 'checkout',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path === ROUTE_PATHS.orders) {
    return {
      name: 'orders',
      path,
      slug: null,
      id: null,
      orderNumber: null,
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path.startsWith(ROUTE_PATHS.orderDetail)) {
    const rawNumber = path.slice(ROUTE_PATHS.orderDetail.length);

    return {
      name: 'order-detail',
      path,
      slug: null,
      id: null,
      orderNumber: rawNumber === '' ? null : decodeURIComponent(rawNumber),
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  if (path.startsWith(ROUTE_PATHS.order)) {
    const rawNumber = path.slice(ROUTE_PATHS.order.length);

    return {
      name: 'order',
      path,
      slug: null,
      id: null,
      orderNumber: rawNumber === '' ? null : decodeURIComponent(rawNumber),
      query: parseCatalogQuery(),
      hash: rawHash,
    };
  }

  return {
    name: 'home',
    path: ROUTE_PATHS.home,
    slug: null,
    id: null,
    orderNumber: null,
    query: parseCatalogQuery(),
    hash: rawHash,
  };
}
