import mongoose, { Schema, model } from 'mongoose';

import {
  ORDER_STATUS_VALUES,
  ORDER_STATUSES,
  PAYMENT_METHOD_VALUES,
  PAYMENT_STATUS_VALUES,
  USER_ROLE_VALUES,
} from '@medicare/shared';

const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{5,18}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{2,9}$/;

const deliveryAddressSchema = new Schema(
  {
    fullName: {
      type: String,
      required: [true, 'The name of the recipient is required'],
      trim: true,
      minlength: [2, 'The name of the recipient must be at least 2 characters long'],
      maxlength: [80, 'The name of the recipient must be at most 80 characters long'],
    },
    phone: {
      type: String,
      required: [true, 'The contact number is required'],
      trim: true,
      maxlength: [20, 'The contact number must be at most 20 characters long'],
      validate: {
        validator: (value) => PHONE_PATTERN.test(value),
        message: 'The contact number may only contain digits, spaces, dashes and a leading +',
      },
    },
    line1: {
      type: String,
      required: [true, 'The address is required'],
      trim: true,
      minlength: [5, 'The address must be at least 5 characters long'],
      maxlength: [160, 'The address must be at most 160 characters long'],
    },
    line2: {
      type: String,
      trim: true,
      maxlength: [160, 'The address must be at most 160 characters long'],
    },
    city: {
      type: String,
      required: [true, 'The city is required'],
      trim: true,
      minlength: [2, 'The city must be at least 2 characters long'],
      maxlength: [80, 'The city must be at most 80 characters long'],
    },
    state: {
      type: String,
      required: [true, 'The state is required'],
      trim: true,
      minlength: [2, 'The state must be at least 2 characters long'],
      maxlength: [80, 'The state must be at most 80 characters long'],
    },
    postalCode: {
      type: String,
      required: [true, 'The postal code is required'],
      trim: true,
      validate: {
        validator: (value) => POSTAL_CODE_PATTERN.test(value),
        message: 'The postal code must be 4 to 10 letters, digits, spaces or dashes',
      },
    },
    country: {
      type: String,
      required: [true, 'The country is required'],
      trim: true,
      minlength: [2, 'The country must be at least 2 characters long'],
      maxlength: [80, 'The country must be at most 80 characters long'],
    },
  },
  { _id: false },
);

const orderItemSchema = new Schema(
  {
    medicineId: {
      type: Schema.Types.ObjectId,
      ref: 'Medicine',
      required: [true, 'The medicine of the order line is required'],
    },
    name: {
      type: String,
      required: [true, 'The name of the ordered medicine is required'],
      trim: true,
      maxlength: [160, 'The name of the ordered medicine must be at most 160 characters long'],
    },
    brand: {
      type: String,
      required: [true, 'The brand of the ordered medicine is required'],
      trim: true,
      maxlength: [120, 'The brand of the ordered medicine must be at most 120 characters long'],
    },
    slug: {
      type: String,
      required: [true, 'The slug of the ordered medicine is required'],
      trim: true,
      maxlength: [140, 'The slug of the ordered medicine must be at most 140 characters long'],
    },
    price: {
      type: Number,
      required: [true, 'The price of the ordered medicine is required'],
      min: [0, 'The price of the ordered medicine cannot be negative'],
    },
    quantity: {
      type: Number,
      required: [true, 'The quantity of the ordered medicine is required'],
      min: [1, 'The quantity of the ordered medicine must be at least 1'],
      validate: {
        validator: (value) => Number.isInteger(value),
        message: 'The quantity of the ordered medicine must be a whole number',
      },
    },
    lineTotal: {
      type: Number,
      required: [true, 'The line total is required'],
      min: [0, 'The line total cannot be negative'],
    },
    requiresPrescription: {
      type: Boolean,
      required: [true, 'The prescription requirement must be stated explicitly'],
    },
    prescriptionId: {
      type: Schema.Types.ObjectId,
      ref: 'Prescription',
    },
  },
  { _id: false },
);

const orderStatusHistorySchema = new Schema(
  {
    status: {
      type: String,
      required: [true, 'The status of the transition is required'],
      enum: {
        values: [...ORDER_STATUS_VALUES],
        message: 'The order status is not supported',
      },
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    changedByName: {
      type: String,
      trim: true,
      maxlength: [80, 'The user name must be at most 80 characters long'],
    },
    changedByRole: {
      type: String,
      enum: {
        values: [...USER_ROLE_VALUES],
        message: 'The user role is not supported',
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'The transition note must be at most 500 characters long'],
    },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    orderNumber: {
      type: String,
      required: [true, 'The order number is required'],
      trim: true,
      maxlength: [32, 'The order number must be at most 32 characters long'],
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'The customer of the order is required'],
      index: true,
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
      required: [true, 'The delivery address is required'],
    },
    subtotal: {
      type: Number,
      required: [true, 'The subtotal is required'],
      min: [0, 'The subtotal cannot be negative'],
    },
    shipping: {
      type: Number,
      required: [true, 'The shipping charge is required'],
      min: [0, 'The shipping charge cannot be negative'],
    },
    total: {
      type: Number,
      required: [true, 'The total is required'],
      min: [0, 'The total cannot be negative'],
    },
    paymentMethod: {
      type: String,
      required: [true, 'The payment method is required'],
      enum: {
        values: [...PAYMENT_METHOD_VALUES],
        message: 'The payment method is not supported',
      },
    },
    paymentStatus: {
      type: String,
      required: [true, 'The payment status is required'],
      enum: {
        values: [...PAYMENT_STATUS_VALUES],
        message: 'The payment status is not supported',
      },
      default: 'pending',
    },
    paymentReference: {
      type: String,
      trim: true,
      maxlength: [128, 'The payment reference must be at most 128 characters long'],
    },
    status: {
      type: String,
      required: [true, 'The order status is required'],
      enum: {
        values: [...ORDER_STATUS_VALUES],
        message: 'The order status is not supported',
      },
      default: ORDER_STATUSES.PLACED,
    },
    statusHistory: {
      type: [orderStatusHistorySchema],
      default: () => [
        {
          status: ORDER_STATUSES.PLACED,
          changedAt: new Date(),
          note: 'Order placed by customer',
        },
      ],
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, 'The cancellation reason must be at most 500 characters long'],
    },
    cancelledAt: {
      type: Date,
    },
    inventoryRestored: {
      type: Boolean,
      default: false,
    },
    inventoryRestoredAt: {
      type: Date,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: [128, 'The idempotency key must be at most 128 characters long'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'orders',
  },
);

/** The readable number of an order is unique in the whole collection. */
orderSchema.index({ orderNumber: 1 }, { unique: true, name: 'order_number_unique' });

/**
 * The idempotency key of a checkout is unique.
 *
 * The sparse index keeps the orders that were placed without a key (the
 * orders of an older client) out of the uniqueness check, while two
 * concurrent checkouts with the same key can never both create an order.
 */
orderSchema.index(
  { idempotencyKey: 1 },
  { unique: true, name: 'order_idempotency_key_unique', sparse: true },
);

/** Prevent the same online gateway payment id from fulfilling two separate orders. */
orderSchema.index(
  { paymentReference: 1 },
  { unique: true, name: 'order_payment_reference_unique', sparse: true },
);

/** The order history of a customer is read newest first. */
orderSchema.index({ userId: 1, createdAt: -1 }, { name: 'order_user_created' });

/** Filter orders by status and date for staff management. */
orderSchema.index({ status: 1, createdAt: -1 }, { name: 'order_status_created' });

/**
 * The registered model.
 *
 * Re-using an already compiled model keeps hot reloads and repeated test
 * imports from triggering a Mongoose OverwriteModelError.
 */
export const Order =
  (mongoose.models.Order) ?? model('Order', orderSchema);
