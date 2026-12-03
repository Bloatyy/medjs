import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/database.js', async (importOriginal) => {
  const actual = await importOriginal();

  return { ...actual, isDatabaseConnected: () => true };
});

vi.mock('../src/services/medicine.service.js', () => ({
  listMedicines: vi.fn(),
  findMedicineById: vi.fn(),
  findMedicineBySlug: vi.fn(),
  listMedicineCategories: vi.fn(),
}));

const { createApp } = await import('../src/app.js');
const service = await import('../src/services/medicine.service.js');

const app = createApp();

const MEDICINE = {
  id: '507f1f77bcf86cd799439011',
  name: 'Cetirizine 10 mg Tablets',
  slug: 'cetirizine-10-tablets',
  description: 'A placeholder description.',
  brand: 'DemoCare Labs',
  category: 'prescription',
  price: 28,
  mrp: 40,
  stock: 120,
  requiresPrescription: false,
  dosageForm: 'tablet',
  strength: '10 mg',
  packSize: '10 Tablets',
  isDemo: true,
  inStock: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const PAGINATION = {
  page: 1,
  limit: 12,
  totalItems: 1,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

beforeEach(() => {
  vi.clearAllMocks();

  vi.mocked(service.listMedicines).mockResolvedValue({
    medicines: [MEDICINE],
    pagination: PAGINATION,
  });

  vi.mocked(service.findMedicineById).mockResolvedValue(MEDICINE);
  vi.mocked(service.findMedicineBySlug).mockResolvedValue(MEDICINE);

  vi.mocked(service.listMedicineCategories).mockResolvedValue({
    categories: [{ slug: 'prescription', label: 'Prescription medicines', count: 1 }],
    total: 1,
  });
});

describe('GET /api/medicines', () => {
  it('returns the catalogue with pagination metadata', async () => {
    const response = await request(app).get('/api/medicines');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.medicines).toHaveLength(1);
    expect(response.body.data.pagination).toEqual(PAGINATION);
    expect(response.body.data.filters).toEqual({
      search: null,
      category: null,
      availability: 'all',
      sort: 'name-asc',
    });
  });

  it('normalises the query before it reaches the service', async () => {
    await request(app).get('/api/medicines?search=%20aspirin%20&page=2&limit=24&sort=price-asc');

    expect(vi.mocked(service.listMedicines)).toHaveBeenCalledWith({
      search: 'aspirin',
      category: null,
      availability: 'all',
      sort: 'price-asc',
      page: 2,
      limit: 24,
    });
  });

  it('ignores unknown query parameters', async () => {
    const response = await request(app).get('/api/medicines?injected=%24ne');

    expect(response.status).toBe(200);
    expect(vi.mocked(service.listMedicines)).toHaveBeenCalledWith(
      expect.objectContaining({ search: '', page: 1 }),
    );
  });

  it('rejects an unknown category', async () => {
    const response = await request(app).get('/api/medicines?category=not-a-category');

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(vi.mocked(service.listMedicines)).not.toHaveBeenCalled();
  });

  it('rejects an unknown sort option', async () => {
    const response = await request(app).get('/api/medicines?sort=drop-table');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a page size above the maximum', async () => {
    const response = await request(app).get('/api/medicines?limit=500');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a page that is not a positive whole number', async () => {
    const response = await request(app).get('/api/medicines?page=abc');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/medicines/categories', () => {
  it('returns the categories with their counts', async () => {
    const response = await request(app).get('/api/medicines/categories');

    expect(response.status).toBe(200);
    expect(response.body.data.categories).toEqual([
      { slug: 'prescription', label: 'Prescription medicines', count: 1 },
    ]);
  });
});

describe('GET /api/medicines/slug/:slug', () => {
  it('returns the medicine', async () => {
    const response = await request(app).get('/api/medicines/slug/cetirizine-10-tablets');

    expect(response.status).toBe(200);
    expect(response.body.data.slug).toBe('cetirizine-10-tablets');
    expect(vi.mocked(service.findMedicineBySlug)).toHaveBeenCalledWith('cetirizine-10-tablets');
  });

  it('rejects a malformed slug', async () => {
    const response = await request(app).get('/api/medicines/slug/Not%20A%20Slug');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_MEDICINE_SLUG');
  });

  it('returns 404 when the medicine does not exist', async () => {
    vi.mocked(service.findMedicineBySlug).mockResolvedValue(null);

    const response = await request(app).get('/api/medicines/slug/missing-medicine');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('MEDICINE_NOT_FOUND');
  });
});

describe('GET /api/medicines/:id', () => {
  it('returns the medicine', async () => {
    const response = await request(app).get('/api/medicines/507f1f77bcf86cd799439011');

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe('507f1f77bcf86cd799439011');
  });

  it('rejects a malformed id', async () => {
    const response = await request(app).get('/api/medicines/not-an-object-id');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_MEDICINE_ID');
    expect(vi.mocked(service.findMedicineById)).not.toHaveBeenCalled();
  });

  it('returns 404 when the medicine does not exist', async () => {
    vi.mocked(service.findMedicineById).mockResolvedValue(null);

    const response = await request(app).get('/api/medicines/507f1f77bcf86cd799439011');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('MEDICINE_NOT_FOUND');
  });
});

