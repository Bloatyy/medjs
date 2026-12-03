
import { Headphones, RotateCcw, ShieldCheck, Truck } from 'lucide-react';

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
