import mongoose, { Schema, model } from 'mongoose';

import { CART_LIMITS } from '@medicare/shared';

const cartItemSchema = new Schema(
  {
    medicineId: {
      type: Schema.Types.ObjectId,
      ref: 'Medicine',
      required: [true, 'The medicine of a cart line is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'The quantity of a cart line is required'],
      min: [1, 'The quantity of a cart line must be at least 1'],
      max: [
        CART_LIMITS.MAX_ITEM_QUANTITY,
        'The quantity of a cart line must be ' + CART_LIMITS.MAX_ITEM_QUANTITY + ' or lower',
      ],
      validate: {
        validator: (value) => Number.isInteger(value),
        message: 'The quantity of a cart line must be a whole number',
      },
    },
    addedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    updatedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
  },
  { _id: false },
);

const cartSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'The owner of the cart is required'],
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'carts',
  },
);

/**
 * One cart per customer.
 *
 * The unique index is what stops two carts of the same account; the service
 * layer always addresses the cart through the id of the session.
 */
cartSchema.index({ userId: 1 }, { unique: true, name: 'cart_user_unique' });

/**
 * The registered model.
 *
 * Re-using an already compiled model keeps hot reloads and repeated test
 * imports from triggering a Mongoose OverwriteModelError.
 */
export const Cart =
  (mongoose.models.Cart) ?? model('Cart', cartSchema);
