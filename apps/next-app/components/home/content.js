
import {
  Baby,
  ClipboardCheck,
  Headphones,
  HeartPulse,
  Pill,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Syringe,
  Truck,
} from 'lucide-react';

export const BENEFITS = [
  {
    id: 'licensed',
    title: 'Licensed & audited',
    description:
      'Every order is dispensed by a registered pharmacist from a verified supply chain.',
    icon: ShieldCheck,
  },
  {
    id: 'delivery',
    title: 'Fast, free delivery',
    description: 'Free doorstep delivery, with every step of your order tracked in your account.',
    icon: Truck,
  },
  {
    id: 'returns',
    title: 'Easy returns',
    description: 'Unused products can be returned within 7 days of delivery, no questions asked.',
    icon: RotateCcw,
  },
  {
    id: 'support',
    title: 'Pharmacist support',
    description: 'Talk to a qualified pharmacist about dosage, interactions and side effects.',
    icon: Headphones,
  },
];

export const STATS = [
  { id: 'orders', value: '120K+', label: 'Orders delivered' },
  { id: 'rating', value: '4.9/5', label: 'Customer rating' },
  { id: 'cities', value: '2,000+', label: 'Cities covered' },
  { id: 'pharmacists', value: '400+', label: 'On-duty pharmacists' },
];

/** The ids are the API category values, so the links filter the catalogue. */
export const CATEGORIES = [
  {
    id: 'prescription',
    title: 'Prescription medicines',
    description: 'Everyday and chronic prescriptions dispensed by licensed pharmacists.',
    icon: Pill,
    hint: 'Upload a prescription',
  },
  {
    id: 'wellness',
    title: 'Vitamins & supplements',
    description: 'Daily immunity, energy and nutrition support for the whole family.',
    icon: Sparkles,
    hint: 'Explore wellness ranges',
  },
  {
    id: 'chronic-care',
    title: 'Heart & diabetes care',
    description: 'Blood pressure, cholesterol and glucose management essentials.',
    icon: HeartPulse,
    hint: 'Monitor at home',
  },
  {
    id: 'diagnostics',
    title: 'Diagnostics & devices',
    description: 'Thermometers, glucometers and monitors you can rely on.',
    icon: Stethoscope,
    hint: 'Clinical-grade devices',
  },
  {
    id: 'first-aid',
    title: 'First aid & dressings',
    description: 'Bandages, antiseptics and wound care for every household.',
    icon: Syringe,
    hint: 'Home care essentials',
  },
  {
    id: 'baby-care',
    title: 'Baby & child care',
    description: 'Gentle, paediatric-safe products for infants and children.',
    icon: Baby,
    hint: 'Paediatric safety checked',
  },
];

export const STEPS = [
  {
    id: 'search',
    title: 'Search or upload',
    description:
      'Find the medicine you need, or upload a photo of your prescription for a pharmacist review.',
    icon: Search,
  },
  {
    id: 'confirm',
    title: 'Confirm your order',
    description:
      'Check your cart and delivery address. A pharmacist reviews every prescription order.',
    icon: ClipboardCheck,
  },
  {
    id: 'track',
    title: 'Track the delivery',
    description: 'Follow your order from the pharmacy to your doorstep, step by step.',
    icon: Truck,
  },
];

/**
 * Sample testimonials for the storefront design. Replace them with real,
 * consented customer reviews before going live: a pharmacy must not publish
 * invented endorsements.
 */
export const TESTIMONIALS = [
  {
    id: 'monthly-refill',
    quote:
      "My father's monthly heart medicines arrive on time, and the pharmacist called once to check a dosage change. That level of care is rare.",
    name: 'Sample customer',
    role: 'Monthly refills',
  },
  {
    id: 'prescription',
    quote:
      'Uploading the prescription took a minute, and I could see exactly when it was approved and when the order left the pharmacy.',
    name: 'Sample customer',
    role: 'Prescription order',
  },
  {
    id: 'reorder',
    quote:
      '"Order again" saves me every month. Prices are clear, delivery is free, and the invoice is right there in my account.',
    name: 'Sample customer',
    role: 'Wellness essentials',
  },
];
