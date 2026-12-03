import { MEDICINE_CATEGORY_LABELS, MEDICINE_CATEGORY_VALUES } from '@medicare/shared';

import { Medicine as MedicineModel } from '../models/Medicine.js';
import { buildCatalogFilter, buildCatalogSkipAndLimit, buildCatalogSort } from './catalogQuery.js';

/**
 * Converts a stored document into the public representation.
 *
 * Only fields that are safe to publish are copied; nothing from the raw
 * document is spread into the response.
 */
export function toPublicMedicine(document) {
  return {
    id: document._id.toString(),
    name: document.name,
    slug: document.slug,
    description: document.description,
    brand: document.brand,
    category: document.category,
    price: document.price,
    mrp: document.mrp,
    stock: document.stock,
    ...(document.imageUrl ? { imageUrl: document.imageUrl } : {}),
    requiresPrescription: document.requiresPrescription,
    dosageForm: document.dosageForm,
    ...(document.strength ? { strength: document.strength } : {}),
    ...(document.packSize ? { packSize: document.packSize } : {}),
    isDemo: document.isDemo,
    isActive: document.isActive,
    inStock: document.stock > 0,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

/** Lists the active medicines that match a catalogue query. */
export async function listMedicines(query) {
  const filter = buildCatalogFilter(query);
  const sort = buildCatalogSort(query.sort);
  const { skip, limit } = buildCatalogSkipAndLimit(query);

  const [documents, totalItems] = await Promise.all([
    MedicineModel.find(filter).sort(sort).skip(skip).limit(limit).exec(),
    MedicineModel.countDocuments(filter).exec(),
  ]);

  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

  return {
    medicines: documents.map(toPublicMedicine),
    pagination: {
      page: query.page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1 && totalItems > 0,
    },
  };
}

/** Finds a single active medicine by its MongoDB id. */
export async function findMedicineById(id) {
  const document = await MedicineModel.findOne({ _id: id, isActive: true }).exec();

  return document ? toPublicMedicine(document) : null;
}

/** Finds a single active medicine by its slug. */
export async function findMedicineBySlug(slug) {
  const document = await MedicineModel.findOne({ slug, isActive: true }).exec();

  return document ? toPublicMedicine(document) : null;
}

/**
 * Counts the active medicines of every category.
 *
 * The front ends read these counts instead of hard-coding them, so the
 * catalogue always reflects the database.
 */
export async function listMedicineCategories() {
  const rows = await MedicineModel.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const counts = new Map(rows.map((row) => [row._id, row.count]));

  const categories = MEDICINE_CATEGORY_VALUES.map((slug) => ({
    slug,
    label: MEDICINE_CATEGORY_LABELS[slug],
    count: counts.get(slug) ?? 0,
  }));

  return { categories, total: categories.length };
}

