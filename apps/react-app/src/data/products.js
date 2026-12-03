

/**
 * Illustrative product data. Prices and ratings are placeholders — the real
 * catalogue is fetched from the API once the medicine catalog module lands.
 */
export const FEATURED_PRODUCTS = [
  {
    id: 'amoxycillin-500',
    name: 'Amoxycillin 500 mg Capsules',
    brand: 'MediCare Essentials',
    price: 89,
    mrp: 120,
    rating: 4.7,
    reviews: 1284,
    visual: 'bottle',
    badge: { label: 'Bestseller', tone: 'primary' },
  },
  {
    id: 'vitamin-d3',
    name: 'Vitamin D3 60,000 IU Softgels',
    brand: 'HealthPlus Nutrition',
    price: 249,
    mrp: 320,
    rating: 4.6,
    reviews: 932,
    visual: 'box',
    badge: { label: "Pharmacist's pick", tone: 'accent' },
  },
  {
    id: 'paracetamol-650',
    name: 'Paracetamol 650 mg Tablets',
    brand: 'MediCare Essentials',
    price: 32,
    mrp: 45,
    rating: 4.8,
    reviews: 2450,
    visual: 'tube',
    badge: { label: 'Best price', tone: 'danger' },
  },
  {
    id: 'bp-monitor',
    name: 'Digital Blood Pressure Monitor',
    brand: 'VitalTrack Devices',
    price: 1299,
    mrp: 1799,
    rating: 4.5,
    reviews: 318,
    visual: 'device',
    badge: { label: 'New', tone: 'neutral' },
  },
];
