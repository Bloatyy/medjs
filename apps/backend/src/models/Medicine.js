import mongoose, { Schema, model } from 'mongoose';

import { DOSAGE_FORM_VALUES, MEDICINE_CATEGORY_VALUES } from '@medicare/shared';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const medicineSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Medicine name is required'],
      trim: true,
      minlength: [2, 'Medicine name must be at least 2 characters long'],
      maxlength: [160, 'Medicine name must be at most 160 characters long'],
    },
    slug: {
      type: String,
      required: [true, 'Medicine slug is required'],
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: [140, 'Medicine slug must be at most 140 characters long'],
      validate: {
        validator: (value) => SLUG_PATTERN.test(value),
        message: 'Medicine slug must be lowercase kebab-case',
      },
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1200, 'Description must be at most 1200 characters long'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: [120, 'Brand must be at most 120 characters long'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: [...MEDICINE_CATEGORY_VALUES],
        message: 'Category must be one of the supported catalogue categories',
      },
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      validate: {
        validator: (value) => Number.isFinite(value),
        message: 'Price must be a finite number',
      },
    },
    mrp: {
      type: Number,
      required: [true, 'MRP is required'],
      min: [0, 'MRP cannot be negative'],
      validate: {
        validator: (value) => Number.isFinite(value),
        message: 'MRP must be a finite number',
      },
    },
    stock: {
      type: Number,
      required: [true, 'Stock is required'],
      min: [0, 'Stock cannot be negative'],
      validate: {
        validator: (value) => Number.isInteger(value),
        message: 'Stock must be a whole number',
      },
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Image URL must be at most 500 characters long'],
    },
    requiresPrescription: {
      type: Boolean,
      required: [true, 'The prescription requirement must be stated explicitly'],
      default: false,
    },
    dosageForm: {
      type: String,
      required: [true, 'Dosage form is required'],
      enum: {
        values: [...DOSAGE_FORM_VALUES],
        message: 'Dosage form must be one of the supported dosage forms',
      },
    },
    strength: {
      type: String,
      trim: true,
      maxlength: [60, 'Strength must be at most 60 characters long'],
    },
    packSize: {
      type: String,
      trim: true,
      maxlength: [60, 'Pack size must be at most 60 characters long'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'medicines',
  },
);

/**
 * Cross-field validation: the list price may never be lower than the selling
 * price.
 *
 * Mongoose runs document middleware as part of validate(), so this rule is
 * enforced whenever a medicine is saved.
 */
medicineSchema.pre('validate', function () {
  const hasBothPrices =
    typeof this.price === 'number' && typeof this.mrp === 'number' && Number.isFinite(this.price);

  if (hasBothPrices && this.mrp < this.price) {
    this.invalidate('mrp', 'MRP must be greater than or equal to the selling price');
  }
});

/**
 * Indexes.
 *
 * Every public catalogue query filters on isActive, so each supporting index
 * starts with that field. The compound indexes cover the four sort options
 * and the two filter dimensions; none of them duplicate another.
 */
medicineSchema.index({ isActive: 1, category: 1 });
medicineSchema.index({ isActive: 1, name: 1 });
medicineSchema.index({ isActive: 1, price: 1 });
medicineSchema.index({ isActive: 1, createdAt: -1 });
medicineSchema.index({ isActive: 1, stock: 1 });

/**
 * The registered model.
 *
 * Re-using an already compiled model keeps hot reloads and repeated test
 * imports from triggering a Mongoose OverwriteModelError.
 */
export const Medicine =
  (mongoose.models.Medicine) ??
  model('Medicine', medicineSchema);

