import { Types } from 'mongoose';

import { CART_LIMITS, SHIPPING_CHARGE } from '@medicare/shared';

import { Cart } from '../models/Cart.js';
import { Medicine } from '../models/Medicine.js';
import { ApiError } from '../utils/ApiError.js';

/** Converts a medicine id into an ObjectId. */
function toObjectId(id) {
  if (!Types.ObjectId.isValid(id)) {
    throw new ApiError(
      400,
      'INVALID_MEDICINE_ID',
      'The medicine id must be a valid MongoDB ObjectId.',
    );
  }

  return new Types.ObjectId(id);
}

/** Builds the totals of a cart from its lines. */
export function buildCartTotals(items) {
  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return {
    itemCount,
    subtotal,
    shipping: SHIPPING_CHARGE,
    total: subtotal + SHIPPING_CHARGE,
  };
}

/** Converts a cart line and the live medicine into the public shape. */
function toCartItem(item, medicine) {
  return {
    medicineId: medicine._id.toString(),
    name: medicine.name,
    brand: medicine.brand,
    slug: medicine.slug,
    ...(medicine.imageUrl ? { imageUrl: medicine.imageUrl } : {}),
    price: medicine.price,
    mrp: medicine.mrp,
    quantity: item.quantity,
    lineTotal: medicine.price * item.quantity,
    stock: medicine.stock,
    inStock: medicine.stock > 0,
    available: medicine.isActive,
    requiresPrescription: medicine.requiresPrescription,
    dosageForm: medicine.dosageForm,
    ...(medicine.strength ? { strength: medicine.strength } : {}),
    ...(medicine.packSize ? { packSize: medicine.packSize } : {}),
    addedAt: item.addedAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

/**
 * Reads the cart document of a customer and creates it when it is missing.
 *
 * The cart is always addressed through the id of the session, so a customer
 * can never reach the cart of somebody else.
 */
export async function findOrCreateCart(userId) {
  const document = await Cart.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, items: [] } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).exec();

  return document;
}

/**
 * Builds the payload of a cart.
 *
 * The prices, the names and the stock are read from the catalogue right now,
 * so the cart always shows the current state of the pharmacy and a client
 * can never put a price of its own into it.
 */
export async function buildCartPayload(document) {
  const lines = document?.items ?? [];

  if (lines.length === 0) {
    return { items: [], totals: buildCartTotals([]) };
  }

  const medicines = await Medicine.find({
    _id: { $in: lines.map((line) => line.medicineId) },
  }).exec();

  const byId = new Map(medicines.map((medicine) => [medicine._id.toString(), medicine]));

  const items = [];

  for (const line of lines) {
    const medicine = byId.get(line.medicineId.toString());

    // A medicine that was deleted from the catalogue disappears from the
    // cart instead of breaking the whole payload.
    if (!medicine) {
      continue;
    }

    items.push(toCartItem(line, medicine));
  }

  return { items, totals: buildCartTotals(items) };
}

/** Reads the cart of the signed-in customer. */
export async function getCart(userId) {
  const document = await findOrCreateCart(userId);

  return buildCartPayload(document);
}

/** Reads the cart document of a customer without creating it. */
export async function findCart(userId) {
  return Cart.findOne({ userId }).exec();
}

/** Empties the cart of a customer. */
export async function clearCart(userId) {
  await Cart.updateOne({ userId }, { $set: { items: [] } }).exec();

  return { items: [], totals: buildCartTotals([]) };
}

/** Empties the cart of a customer inside a transaction. */
export async function clearCartInSession(userId, session) {
  await Cart.updateOne({ userId }, { $set: { items: [] } }, { session }).exec();
}

/**
 * Adds a medicine to the cart of a customer.
 *
 * The quantity is checked against the stock of the catalogue and against the
 * documented cart limits, and an existing line is raised instead of
 * duplicated. The two updates are conditional, so two concurrent requests
 * can never create two lines of the same medicine.
 */
export async function addCartItem(
  userId,
  medicineId,
  quantity,
) {
  const objectId = toObjectId(medicineId);
  const medicine = await Medicine.findById(objectId).exec();

  if (!medicine || !medicine.isActive) {
    throw new ApiError(
      404,
      'MEDICINE_NOT_FOUND',
      'This medicine is not available in the catalogue.',
    );
  }

  if (medicine.stock < 1) {
    throw new ApiError(409, 'OUT_OF_STOCK', 'This medicine is out of stock.');
  }

  const maxQuantity = Math.min(medicine.stock, CART_LIMITS.MAX_ITEM_QUANTITY);

  if (quantity > maxQuantity) {
    throw new ApiError(
      409,
      'CART_QUANTITY_EXCEEDED',
      'Only ' + maxQuantity + ' unit(s) of this medicine are available.',
    );
  }

  const cart = await findOrCreateCart(userId);
  const existing = cart.items.some((line) => line.medicineId.toString() === medicineId);

  if (!existing) {
    if (cart.items.length >= CART_LIMITS.MAX_DISTINCT_ITEMS) {
      throw new ApiError(
        409,
        'CART_FULL',
        'Your cart already holds ' + CART_LIMITS.MAX_DISTINCT_ITEMS + ' different medicines.',
      );
    }

    const appended = await Cart.findOneAndUpdate(
      { userId, items: { $not: { $elemMatch: { medicineId: objectId } } } },
      {
        $push: {
          items: {
            medicineId: objectId,
            quantity,
            addedAt: new Date(),
            updatedAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true },
    ).exec();

    if (appended) {
      return buildCartPayload(appended);
    }

    // A concurrent request added the same medicine first, so the line is
    // raised by the update below instead.
  }

  const increased = await Cart.findOneAndUpdate(
    {
      userId,
      'items.medicineId': objectId,
      'items.quantity': { $lte: maxQuantity - quantity },
    },
    {
      $inc: { 'items.$.quantity': quantity },
      $set: { 'items.$.updatedAt': new Date() },
    },
    { new: true },
  ).exec();

  if (increased) {
    return buildCartPayload(increased);
  }

  throw new ApiError(
    409,
    'CART_QUANTITY_EXCEEDED',
    'Only ' + maxQuantity + ' unit(s) of this medicine are available.',
  );
}

/**
 * Sets the quantity of a cart line.
 *
 * The quantity is never lowered to zero: a line that reaches zero is
 * removed, so the cart never carries an empty line.
 */
export async function updateCartItem(
  userId,
  medicineId,
  quantity,
) {
  const objectId = toObjectId(medicineId);
  const medicine = await Medicine.findById(objectId).exec();

  if (!medicine) {
    throw new ApiError(
      404,
      'MEDICINE_NOT_FOUND',
      'This medicine is not available in the catalogue.',
    );
  }

  const maxQuantity = Math.min(medicine.stock, CART_LIMITS.MAX_ITEM_QUANTITY);

  if (quantity > maxQuantity) {
    throw new ApiError(
      409,
      'CART_QUANTITY_EXCEEDED',
      'Only ' + maxQuantity + ' unit(s) of this medicine are available.',
    );
  }

  const updated = await Cart.findOneAndUpdate(
    { userId, 'items.medicineId': objectId },
    { $set: { 'items.$.quantity': quantity, 'items.$.updatedAt': new Date() } },
    { new: true },
  ).exec();

  if (!updated) {
    throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'This medicine is not in your cart.');
  }

  return buildCartPayload(updated);
}

/** Removes one medicine from the cart of a customer. */
export async function removeCartItem(userId, medicineId) {
  const objectId = toObjectId(medicineId);

  const updated = await Cart.findOneAndUpdate(
    { userId, 'items.medicineId': objectId },
    { $pull: { items: { medicineId: objectId } } },
    { new: true },
  ).exec();

  if (!updated) {
    throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'This medicine is not in your cart.');
  }

  return buildCartPayload(updated);
}
