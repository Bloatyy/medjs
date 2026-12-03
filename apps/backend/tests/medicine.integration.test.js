import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { withTestDatabaseSuffix } from './helpers/testDatabase.js';

const TEST_URI = process.env.MONGODB_TEST_URI;

/** The catalogue suite owns its own database so the suites never collide. */
const SUITE_URI = TEST_URI ? withTestDatabaseSuffix(TEST_URI, 'medicines') : undefined;

/**
 * These tests exercise the real MongoDB driver.
 *
 * They are skipped unless a dedicated test database is configured, so the
 * ordinary unit test run never depends on a running database.
 */
const describeIntegration = TEST_URI ? describe : describe.skip;

const FIXTURES = [
  {
    name: 'Cetirizine 10 mg Tablets',
    slug: 'test-cetirizine-10-tablets',
    description: 'Integration test fixture.',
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
  },
  {
    name: 'Amoxycillin 500 mg Capsules',
    slug: 'test-amoxycillin-500-capsules',
    description: 'Integration test fixture.',
    brand: 'DemoCare Labs',
    category: 'prescription',
    price: 89,
    mrp: 120,
    stock: 0,
    requiresPrescription: true,
    dosageForm: 'capsule',
    strength: '500 mg',
    packSize: '10 Capsules',
    isActive: true,
    isDemo: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Vitamin D3 60,000 IU Softgels',
    slug: 'test-vitamin-d3-60000-iu-softgels',
    description: 'Integration test fixture.',
    brand: 'DemoWell Nutrition',
    category: 'wellness',
    price: 249,
    mrp: 320,
    stock: 85,
    requiresPrescription: false,
    dosageForm: 'capsule',
    strength: '60,000 IU',
    packSize: '10 Softgels',
    isActive: true,
    isDemo: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'Retired Medicine',
    slug: 'test-retired-medicine',
    description: 'Integration test fixture.',
    brand: 'DemoCare Labs',
    category: 'wellness',
    price: 10,
    mrp: 10,
    stock: 5,
    requiresPrescription: false,
    dosageForm: 'tablet',
    strength: 'Standard',
    packSize: '10 Tablets',
    isActive: false,
    isDemo: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

describeIntegration('medicine catalogue against a real MongoDB', () => {
  let app;
  let Medicine;

  beforeAll(async () => {
    const { createApp } = await import('../src/app.js');
    const models = await import('../src/models/Medicine.js');

    app = createApp();
    Medicine = models.Medicine;

    await mongoose.connect(SUITE_URI);
    await Medicine.createIndexes();
  });

  beforeEach(async () => {
    await Medicine.deleteMany({});
    await Medicine.insertMany(FIXTURES);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('returns only the active medicines', async () => {
    const response = await request(app).get('/api/medicines');

    expect(response.status).toBe(200);
    expect(response.body.data.pagination.totalItems).toBe(3);
    expect(
      response.body.data.medicines.map((medicine) => medicine.slug),
    ).not.toContain('test-retired-medicine');
  });

  it('searches by name and by brand, case-insensitively', async () => {
    const response = await request(app).get('/api/medicines?search=CETIR');

    expect(response.body.data.medicines).toHaveLength(1);
    expect(response.body.data.medicines[0].slug).toBe('test-cetirizine-10-tablets');
  });

  it('treats a regular expression as a literal search term', async () => {
    const response = await request(app).get('/api/medicines?search=.*');

    expect(response.body.data.pagination.totalItems).toBe(0);
  });

  it('filters by category', async () => {
    const response = await request(app).get('/api/medicines?category=wellness');

    expect(response.body.data.medicines).toHaveLength(1);
    expect(response.body.data.medicines[0].category).toBe('wellness');
  });

  it('filters by availability', async () => {
    const response = await request(app).get('/api/medicines?availability=in-stock');

    expect(response.body.data.pagination.totalItems).toBe(2);
    expect(
      response.body.data.medicines.every((medicine) => medicine.inStock),
    ).toBe(true);
  });

  it('sorts by price', async () => {
    const ascending = await request(app).get('/api/medicines?sort=price-asc');
    const descending = await request(app).get('/api/medicines?sort=price-desc');

    const ascendingPrices = ascending.body.data.medicines.map(
      (medicine) => medicine.price,
    );
    const descendingPrices = descending.body.data.medicines.map(
      (medicine) => medicine.price,
    );

    expect(ascendingPrices).toEqual([...ascendingPrices].sort((a, b) => a - b));
    expect(descendingPrices).toEqual([...descendingPrices].sort((a, b) => b - a));
  });

  it('paginates the results', async () => {
    const firstPage = await request(app).get('/api/medicines?limit=2&page=1');
    const secondPage = await request(app).get('/api/medicines?limit=2&page=2');

    expect(firstPage.body.data.medicines).toHaveLength(2);
    expect(secondPage.body.data.medicines).toHaveLength(1);
    expect(firstPage.body.data.pagination.totalPages).toBe(2);
    expect(firstPage.body.data.pagination.hasNextPage).toBe(true);
    expect(secondPage.body.data.pagination.hasPreviousPage).toBe(true);
  });

  it('reads a single medicine by slug and by id', async () => {
    const bySlug = await request(app).get('/api/medicines/slug/test-cetirizine-10-tablets');
    const byId = await request(app).get(
      '/api/medicines/' + bySlug.body.data.id,
    );

    expect(bySlug.status).toBe(200);
    expect(byId.status).toBe(200);
    expect(byId.body.data.slug).toBe('test-cetirizine-10-tablets');
  });

  it('counts the active medicines of every category', async () => {
    const response = await request(app).get('/api/medicines/categories');

    const categories = response.body.data.categories;
    const prescription = categories.find((category) => category.slug === 'prescription');
    const wellness = categories.find((category) => category.slug === 'wellness');

    expect(prescription?.count).toBe(2);
    expect(wellness?.count).toBe(1);
  });
});

