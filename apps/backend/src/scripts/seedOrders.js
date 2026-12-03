import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

import { config as loadDotenv } from 'dotenv';

import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  SHIPPING_CHARGE,
  USER_ROLES,
} from '@medicare/shared';

import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { parseEnv } from '../config/env.js';
import { Medicine } from '../models/Medicine.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

loadDotenv({ path: [resolve(process.cwd(), '.env'), resolve(repoRoot, '.env')] });

const ADDRESS_DELHI = {
  fullName: 'Rahul Kumar',
  phone: '+91 98765 43210',
  line1: 'B-14, Second Floor',
  line2: 'Greater Kailash II',
  city: 'New Delhi',
  state: 'Delhi',
  postalCode: '110048',
  country: 'India',
};

const ADDRESS_MUMBAI = {
  fullName: 'Rahul Kumar',
  phone: '+91 98765 43210',
  line1: 'Flat 7A, Oberoi Springs',
  line2: 'Andheri West',
  city: 'Mumbai',
  state: 'Maharashtra',
  postalCode: '400053',
  country: 'India',
};

const BLUEPRINTS = [
  {
    status: ORDER_STATUSES.PLACED,
    paymentStatus: PAYMENT_STATUSES.PENDING,
    slugs: [
      'dolo-650-paracetamol-tablets',
      'cetirizine-10-tablets',
      'vitamin-c-1000-chewable-tablets',
    ],
    quantities: [2, 1, 1],
    daysAgo: 0,
    address: ADDRESS_DELHI,
  },
  {
    status: ORDER_STATUSES.CONFIRMED,
    paymentStatus: PAYMENT_STATUSES.PENDING,
    slugs: ['multivitamin-daily-tablets', 'omega-3-fish-oil-1000-softgels'],
    quantities: [1, 1],
    daysAgo: 1,
    address: ADDRESS_DELHI,
  },
  {
    status: ORDER_STATUSES.PROCESSING,
    paymentStatus: PAYMENT_STATUSES.PENDING,
    slugs: ['metformin-500-tablets', 'telmisartan-40-tablets', 'atorvastatin-10-tablets'],
    quantities: [2, 1, 1],
    daysAgo: 2,
    address: ADDRESS_MUMBAI,
  },
  {
    status: ORDER_STATUSES.READY_FOR_DISPATCH,
    paymentStatus: PAYMENT_STATUSES.PENDING,
    slugs: ['digital-thermometer', 'band-aid-fabric-bandages-40', 'dettol-antiseptic-liquid-250ml'],
    quantities: [1, 1, 2],
    daysAgo: 3,
    address: ADDRESS_DELHI,
  },
  {
    status: ORDER_STATUSES.SHIPPED,
    paymentStatus: PAYMENT_STATUSES.PAID,
    slugs: ['vitamin-d3-60000-iu-softgels', 'calcium-500-vitamin-d3-tablets'],
    quantities: [1, 1],
    daysAgo: 5,
    address: ADDRESS_MUMBAI,
  },
  {
    status: ORDER_STATUSES.OUT_FOR_DELIVERY,
    paymentStatus: PAYMENT_STATUSES.PAID,
    slugs: [
      'p-250-paracetamol-syrup-60ml',
      'nasivion-saline-baby-nasal-drops',
      'woodwards-gripe-water-130ml',
    ],
    quantities: [2, 1, 1],
    daysAgo: 7,
    address: ADDRESS_DELHI,
  },
  {
    status: ORDER_STATUSES.DELIVERED,
    paymentStatus: PAYMENT_STATUSES.PAID,
    slugs: ['digital-blood-pressure-monitor', 'blood-glucose-monitor-kit'],
    quantities: [1, 1],
    daysAgo: 10,
    address: ADDRESS_MUMBAI,
  },
  {
    status: ORDER_STATUSES.DELIVERED,
    paymentStatus: PAYMENT_STATUSES.PAID,
    slugs: [
      'ashwagandha-600-capsules',
      'whey-protein-isolate-chocolate-1kg',
      'melatonin-5-sleep-tablets',
    ],
    quantities: [1, 1, 1],
    daysAgo: 14,
    address: ADDRESS_DELHI,
  },
  {
    status: ORDER_STATUSES.CANCELLED,
    paymentStatus: PAYMENT_STATUSES.FAILED,
    slugs: ['ibuprofen-400-tablets', 'volini-pain-relief-gel-50g'],
    quantities: [1, 1],
    daysAgo: 8,
    address: ADDRESS_DELHI,
    cancellationReason: 'Customer requested cancellation before dispatch.',
  },
];

function orderNumberFor(daysAgo) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  const day = date.toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = randomBytes(4).toString('hex').toUpperCase();
  return 'MCX-' + day + '-' + suffix;
}

function dateDaysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

/**
 * Builds a plausible status history up to and including the target status.
 *
 * Each step is spread over a few hours so the dashboard timeline looks real.
 */
function buildStatusHistory(
  target,
  placedAt,
  cancellationReason,
) {
  const flow = [
    ORDER_STATUSES.PLACED,
    ORDER_STATUSES.CONFIRMED,
    ORDER_STATUSES.PROCESSING,
    ORDER_STATUSES.READY_FOR_DISPATCH,
    ORDER_STATUSES.SHIPPED,
    ORDER_STATUSES.OUT_FOR_DELIVERY,
    ORDER_STATUSES.DELIVERED,
  ];

  if (target === ORDER_STATUSES.CANCELLED) {
    const cancelledAt = new Date(placedAt.getTime() + 1000 * 60 * 60 * 4);
    return {
      history: [
        {
          status: ORDER_STATUSES.PLACED,
          changedAt: placedAt,
          note: 'Order placed by customer',
        },
        {
          status: ORDER_STATUSES.CONFIRMED,
          changedAt: new Date(placedAt.getTime() + 1000 * 60 * 60),
          note: 'Order confirmed by staff',
        },
        {
          status: ORDER_STATUSES.CANCELLED,
          changedAt: cancelledAt,
          note: cancellationReason ?? 'Order cancelled',
        },
      ],
      cancelledAt,
    };
  }

  const targetIndex = flow.indexOf(target);
  const notes = {
    [ORDER_STATUSES.PLACED]: 'Order placed by customer',
    [ORDER_STATUSES.CONFIRMED]: 'Order confirmed by staff',
    [ORDER_STATUSES.PROCESSING]: 'Pharmacist processing order',
    [ORDER_STATUSES.READY_FOR_DISPATCH]: 'Order packed and ready for dispatch',
    [ORDER_STATUSES.SHIPPED]: 'Order handed to courier',
    [ORDER_STATUSES.OUT_FOR_DELIVERY]: 'Courier out for delivery',
    [ORDER_STATUSES.DELIVERED]: 'Order delivered to customer',
    [ORDER_STATUSES.CANCELLED]: 'Order cancelled',
  };

  const history = flow.slice(0, targetIndex + 1).map((status, index) => ({
    status,
    changedAt: new Date(placedAt.getTime() + index * 1000 * 60 * 60 * 6),
    note: notes[status],
  }));

  return { history };
}

async function main() {
  const env = parseEnv();

  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured.');
  }

  await connectDatabase(env.DATABASE_URL);

  try {
    const customer = await User.findOne({ role: USER_ROLES.CUSTOMER, isActive: true }).sort({
      createdAt: 1,
    });

    if (!customer) {
      throw new Error(
        'No active customer found. Create one with: npm run user:create -- --email <addr> --role customer',
      );
    }

    console.log('Seeding test orders for customer: ' + customer.email);

    const existing = await Order.countDocuments({ userId: customer._id });
    if (existing > 0) {
      console.log('  removing ' + existing + ' existing orders for this customer');
      await Order.deleteMany({ userId: customer._id });
    }

    let created = 0;

    for (const blueprint of BLUEPRINTS) {
      const slugs = blueprint.slugs;
      const quantities = blueprint.quantities;

      const medicines = await Medicine.find({ slug: { $in: slugs } });
      const bySlug = new Map(medicines.map((m) => [m.slug, m]));

      const items = slugs
        .map((slug, index) => {
          const med = bySlug.get(slug);
          if (!med) return null;
          const quantity = quantities[index] ?? 1;
          return {
            medicineId: med._id,
            name: med.name,
            brand: med.brand,
            slug: med.slug,
            price: med.price,
            quantity,
            lineTotal: med.price * quantity,
            requiresPrescription: med.requiresPrescription,
          };
        })
        .filter((item) => item !== null);

      if (items.length === 0) {
        console.log('  skipped (no catalogue match): ' + slugs.join(', '));
        continue;
      }

      const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
      const placedAt = dateDaysAgo(blueprint.daysAgo);
      const { history, cancelledAt } = buildStatusHistory(
        blueprint.status,
        placedAt,
        blueprint.cancellationReason,
      );

      await Order.create({
        orderNumber: orderNumberFor(blueprint.daysAgo),
        userId: customer._id,
        items,
        deliveryAddress: blueprint.address,
        subtotal,
        shipping: SHIPPING_CHARGE,
        total: subtotal + SHIPPING_CHARGE,
        paymentMethod: PAYMENT_METHODS.CASH_ON_DELIVERY,
        paymentStatus: blueprint.paymentStatus,
        status: blueprint.status,
        statusHistory: history,
        cancellationReason: blueprint.cancellationReason,
        cancelledAt,
        inventoryRestored: blueprint.status === ORDER_STATUSES.CANCELLED,
        inventoryRestoredAt:
          blueprint.status === ORDER_STATUSES.CANCELLED && cancelledAt ? cancelledAt : undefined,
        createdAt: placedAt,
        // The last status change is the last update; placedAt is the fallback
        // the strict index check asks for (history always has an entry).
        updatedAt: history[history.length - 1]?.changedAt ?? placedAt,
      });

      created += 1;
      console.log(
        '  + ' +
          blueprint.status.padEnd(20) +
          ' ₹' +
          String(subtotal).padStart(5) +
          '  ' +
          items.length +
          ' items  (' +
          blueprint.daysAgo +
          'd ago)',
      );
    }

    console.log('Done. Created ' + created + ' orders.');
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('Order seed failed.');
  console.error(error instanceof Error ? (error.stack ?? error.message) : error);
  process.exitCode = 1;
});
