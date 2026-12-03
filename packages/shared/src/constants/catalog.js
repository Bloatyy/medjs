/**
 * Controlled vocabulary for the MediCare+ medicine catalogue.
 *
 * These values are the single source of truth for the API, both front ends
 * and the seed script. Adding a category here is the only step required to
 * make it a valid filter value everywhere.
 */
export const MEDICINE_CATEGORIES = {
  PRESCRIPTION: 'prescription',
  WELLNESS: 'wellness',
  CHRONIC_CARE: 'chronic-care',
  DIAGNOSTICS: 'diagnostics',
  FIRST_AID: 'first-aid',
  BABY_CARE: 'baby-care',
};

/** Ordered list of every valid category value. */
export const MEDICINE_CATEGORY_VALUES = [
  MEDICINE_CATEGORIES.PRESCRIPTION,
  MEDICINE_CATEGORIES.WELLNESS,
  MEDICINE_CATEGORIES.CHRONIC_CARE,
  MEDICINE_CATEGORIES.DIAGNOSTICS,
  MEDICINE_CATEGORIES.FIRST_AID,
  MEDICINE_CATEGORIES.BABY_CARE,
];

/** Human readable label for every category, shared by both front ends. */
export const MEDICINE_CATEGORY_LABELS = {
  [MEDICINE_CATEGORIES.PRESCRIPTION]: 'Prescription medicines',
  [MEDICINE_CATEGORIES.WELLNESS]: 'Vitamins & supplements',
  [MEDICINE_CATEGORIES.CHRONIC_CARE]: 'Heart & diabetes care',
  [MEDICINE_CATEGORIES.DIAGNOSTICS]: 'Diagnostics & devices',
  [MEDICINE_CATEGORIES.FIRST_AID]: 'First aid & dressings',
  [MEDICINE_CATEGORIES.BABY_CARE]: 'Baby & child care',
};

/** Controlled set of dosage forms a catalogue entry can declare. */
export const DOSAGE_FORMS = {
  TABLET: 'tablet',
  CAPSULE: 'capsule',
  SYRUP: 'syrup',
  CREAM: 'cream',
  OINTMENT: 'ointment',
  DROPS: 'drops',
  INHALER: 'inhaler',
  INJECTION: 'injection',
  POWDER: 'powder',
  GEL: 'gel',
  DEVICE: 'device',
  KIT: 'kit',
};

export const DOSAGE_FORM_VALUES = [
  DOSAGE_FORMS.TABLET,
  DOSAGE_FORMS.CAPSULE,
  DOSAGE_FORMS.SYRUP,
  DOSAGE_FORMS.CREAM,
  DOSAGE_FORMS.OINTMENT,
  DOSAGE_FORMS.DROPS,
  DOSAGE_FORMS.INHALER,
  DOSAGE_FORMS.INJECTION,
  DOSAGE_FORMS.POWDER,
  DOSAGE_FORMS.GEL,
  DOSAGE_FORMS.DEVICE,
  DOSAGE_FORMS.KIT,
];

/** Human readable label for every dosage form. */
export const DOSAGE_FORM_LABELS = {
  [DOSAGE_FORMS.TABLET]: 'Tablet',
  [DOSAGE_FORMS.CAPSULE]: 'Capsule',
  [DOSAGE_FORMS.SYRUP]: 'Syrup',
  [DOSAGE_FORMS.CREAM]: 'Cream',
  [DOSAGE_FORMS.OINTMENT]: 'Ointment',
  [DOSAGE_FORMS.DROPS]: 'Drops',
  [DOSAGE_FORMS.INHALER]: 'Inhaler',
  [DOSAGE_FORMS.INJECTION]: 'Injection',
  [DOSAGE_FORMS.POWDER]: 'Powder',
  [DOSAGE_FORMS.GEL]: 'Gel',
  [DOSAGE_FORMS.DEVICE]: 'Device',
  [DOSAGE_FORMS.KIT]: 'Kit',
};

/** Stock filter values accepted by GET /api/medicines. */
export const CATALOG_AVAILABILITY = {
  ALL: 'all',
  IN_STOCK: 'in-stock',
};

export const CATALOG_AVAILABILITY_VALUES = [
  CATALOG_AVAILABILITY.ALL,
  CATALOG_AVAILABILITY.IN_STOCK,
];

/** Sort options accepted by GET /api/medicines. */
export const CATALOG_SORT_OPTIONS = {
  NAME_ASC: 'name-asc',
  PRICE_ASC: 'price-asc',
  PRICE_DESC: 'price-desc',
  NEWEST: 'newest',
};

export const CATALOG_SORT_VALUES = [
  CATALOG_SORT_OPTIONS.NAME_ASC,
  CATALOG_SORT_OPTIONS.PRICE_ASC,
  CATALOG_SORT_OPTIONS.PRICE_DESC,
  CATALOG_SORT_OPTIONS.NEWEST,
];

/** Readable label for every sort option. */
export const CATALOG_SORT_LABELS = {
  [CATALOG_SORT_OPTIONS.NAME_ASC]: 'Name (A-Z)',
  [CATALOG_SORT_OPTIONS.PRICE_ASC]: 'Price (low to high)',
  [CATALOG_SORT_OPTIONS.PRICE_DESC]: 'Price (high to low)',
  [CATALOG_SORT_OPTIONS.NEWEST]: 'Newest first',
};

/** Pagination bounds shared by the API and both front ends. */
export const CATALOG_PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 12,
  MAX_LIMIT: 48,
  /** Hard ceiling for the page number, so an absurd page value stays cheap. */
  MAX_PAGE: 1000,
};

/** Maximum length of the free text search term. */
export const CATALOG_SEARCH_MAX_LENGTH = 120;

/** Stock level at or below which an entry is flagged as running low. */
export const LOW_STOCK_THRESHOLD = 5;
