import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';

import { Medicine } from '../src/models/Medicine.js';

const VALID_MEDICINE = {
  name: 'Cetirizine 10 mg Tablets',
  slug: 'cetirizine-10-tablets',
  description: 'A placeholder description used by the validation tests.',
  brand: 'DemoCare Labs',
  category: 'prescription',
  price: 28,
  mrp: 40,
  stock: 120,
  requiresPrescription: false,
  dosageForm: 'tablet',
  strength: '10 mg',
  packSize: '10 Tablets',
  isActive: true,
  isDemo: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

/** Runs the document validation and returns the paths that failed. */
async function validationErrors(overrides = {}) {
  const medicine = new Medicine({ ...VALID_MEDICINE, ...overrides });

  try {
    await medicine.validate();
    return [];
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return Object.keys(error.errors);
    }

    throw error;
  }
}

describe('Medicine model validation', () => {
  it('accepts a complete medicine', async () => {
    expect(await validationErrors()).toEqual([]);
  });

  it('requires a name and a slug', async () => {
    const errors = await validationErrors({ name: '', slug: '' });

    expect(errors).toContain('name');
    expect(errors).toContain('slug');
  });

  it('rejects a negative price', async () => {
    expect(await validationErrors({ price: -1 })).toContain('price');
  });

  it('rejects an MRP that is lower than the selling price', async () => {
    expect(await validationErrors({ price: 120, mrp: 80 })).toContain('mrp');
  });

  it('accepts an MRP that equals the selling price', async () => {
    expect(await validationErrors({ price: 80, mrp: 80 })).toEqual([]);
  });

  it('rejects negative stock', async () => {
    expect(await validationErrors({ stock: -5 })).toContain('stock');
  });

  it('rejects a fractional stock level', async () => {
    expect(await validationErrors({ stock: 1.5 })).toContain('stock');
  });

  it('rejects a category outside the controlled set', async () => {
    const medicine = new Medicine({ ...VALID_MEDICINE, category: 'not-a-category' });

    try {
      await medicine.validate();
      expect.unreachable('the validation should have failed');
    } catch (error) {
      expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
      expect(Object.keys((error).errors)).toContain('category');
    }
  });

  it('rejects a dosage form outside the controlled set', async () => {
    const medicine = new Medicine({ ...VALID_MEDICINE, dosageForm: 'potion' });

    try {
      await medicine.validate();
      expect.unreachable('the validation should have failed');
    } catch (error) {
      expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
      expect(Object.keys((error).errors)).toContain('dosageForm');
    }
  });

  it('rejects a slug that is not kebab-case', async () => {
    const medicine = new Medicine({ ...VALID_MEDICINE, slug: 'Not A Slug' });

    try {
      await medicine.validate();
      expect.unreachable('the validation should have failed');
    } catch (error) {
      expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
      expect(Object.keys((error).errors)).toContain('slug');
    }
  });

  it('requires the prescription flag to be stated explicitly', async () => {
    const medicine = new Medicine({ ...VALID_MEDICINE });
    medicine.set('requiresPrescription', undefined);

    try {
      await medicine.validate();
      expect.unreachable('the validation should have failed');
    } catch (error) {
      expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
      expect(Object.keys((error).errors)).toContain(
        'requiresPrescription',
      );
    }
  });
});

