import { randomBytes } from 'node:crypto';

import { DOSAGE_FORMS, MEDICINE_CATEGORIES } from '@medicare/shared';

/**
 * Builds a valid private storage key for a prescription fixture.
 *
 * The key never points at a real file: the cart and the checkout tests only
 * work with the metadata of a prescription.
 */
export function buildFileKey() {
  return 'prescriptions/2026/01/' + randomBytes(24).toString('hex') + '.pdf';
}

/**
 * Creates a catalogue entry for a test.
 *
 * The values are placeholders that only exist inside the test database.
 */
export async function createMedicineFixture(
  Model,
  input = {},
) {
  const name = input.name ?? 'Test Medicine';
  const price = input.price ?? 100;

  const document = await Model.create({
    name,
    slug: input.slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now(),
    description: 'A placeholder catalogue entry used by the test suite.',
    brand: 'TestCare Labs',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price,
    mrp: input.mrp ?? price + 20,
    stock: input.stock ?? 10,
    requiresPrescription: input.requiresPrescription ?? false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '500 mg',
    packSize: '10 tablets',
    isActive: input.isActive ?? true,
    isDemo: true,
  });

  return {
    id: document._id.toString(),
    name,
    price,
    stock: input.stock ?? 10,
  };
}
