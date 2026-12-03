import { randomBytes } from 'node:crypto';

import mongoose, { Types } from 'mongoose';

import {
  canRoleTransitionOrderStatus,
  CUSTOMER_CANCELLABLE_STATUSES,
  ORDER_STATUSES,
  USER_ROLES,
} from '@medicare/shared';

import { supportsTransactions } from '../config/database.js';
import { Medicine } from '../models/Medicine.js';
import { Order as OrderModel } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Builds the readable number of an order.
 *
 * The number carries the day of the order and a random suffix, so a customer
 * can read it out loud. The unique index of the collection is the real
 * guarantee that no number is used twice.
 */
export function generateOrderNumber() {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = randomBytes(4).toString('hex').toUpperCase();

  return 'MCX-' + day + '-' + suffix;
}

/** Converts a stored order into the public representation. */
export function toPublicOrder(document) {
  const items = document.items.map((item) => ({
    medicineId: item.medicineId.toString(),
    name: item.name,
    brand: item.brand,
    slug: item.slug,
    price: item.price,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
    requiresPrescription: item.requiresPrescription,
    prescriptionId: item.prescriptionId ? item.prescriptionId.toString() : null,
  }));

  const address = document.deliveryAddress;

  const deliveryAddress = {
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2 ?? null,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
  };

  const statusHistory = (document.statusHistory ?? []).map((h) => ({
    status: h.status,
    changedAt: h.changedAt.toISOString(),
    ...(h.changedBy ? { changedBy: h.changedBy.toString() } : {}),
    ...(h.changedByName ? { changedByName: h.changedByName } : {}),
    ...(h.changedByRole ? { changedByRole: h.changedByRole } : {}),
    ...(h.note ? { note: h.note } : {}),
  }));

  return {
    id: document._id.toString(),
    orderNumber: document.orderNumber,
    status: document.status,
    paymentMethod: document.paymentMethod,
    paymentStatus: document.paymentStatus,
    ...(document.paymentReference ? { paymentReference: document.paymentReference } : {}),
    items,
    deliveryAddress,
    subtotal: document.subtotal,
    shipping: document.shipping,
    total: document.total,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    statusHistory,
    ...(document.cancellationReason ? { cancellationReason: document.cancellationReason } : {}),
    ...(document.cancelledAt ? { cancelledAt: document.cancelledAt.toISOString() } : {}),
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

/** Stores a new order. */
export async function createOrder(
  input,
  session,
) {
  const documents = await OrderModel.create(
    [
      {
        orderNumber: input.orderNumber,
        userId: new Types.ObjectId(input.userId),
        items: input.items.map((item) => ({
          medicineId: item.medicineId,
          name: item.name,
          brand: item.brand,
          slug: item.slug,
          price: item.price,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
          requiresPrescription: item.requiresPrescription,
          ...(item.prescriptionId ? { prescriptionId: item.prescriptionId } : {}),
        })),
        deliveryAddress: {
          fullName: input.deliveryAddress.fullName,
          phone: input.deliveryAddress.phone,
          line1: input.deliveryAddress.line1,
          ...(input.deliveryAddress.line2 ? { line2: input.deliveryAddress.line2 } : {}),
          city: input.deliveryAddress.city,
          state: input.deliveryAddress.state,
          postalCode: input.deliveryAddress.postalCode,
          country: input.deliveryAddress.country,
        },
        subtotal: input.subtotal,
        shipping: input.shipping,
        total: input.total,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentStatus,
        ...(input.paymentReference ? { paymentReference: input.paymentReference } : {}),
        status: ORDER_STATUSES.PLACED,
        statusHistory: [
          {
            status: ORDER_STATUSES.PLACED,
            changedAt: new Date(),
            note: 'Order placed by customer',
          },
        ],
        ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      },
    ],
    session ? { session } : undefined,
  );

  const document = documents[0];

  if (!document) {
    throw new ApiError(500, 'ORDER_NOT_CREATED', 'The order could not be stored.');
  }

  return toPublicOrder(document);
}

/** Reads an order of a customer by its number. */
export async function findOrderByNumber(
  userId,
  orderNumber,
) {
  const document = await OrderModel.findOne({
    userId,
    orderNumber: orderNumber.trim().toUpperCase(),
  }).exec();

  return document ? toPublicOrder(document) : null;
}

/**
 * Finds an order by its identifier (either MongoDB _id or orderNumber)
 * for a specific user.
 */
export async function findCustomerOrderById(
  userId,
  idOrOrderNumber,
) {
  const trimmed = idOrOrderNumber.trim();
  const query = Types.ObjectId.isValid(trimmed)
    ? { userId, $or: [{ _id: new Types.ObjectId(trimmed) }, { orderNumber: trimmed.toUpperCase() }] }
    : { userId, orderNumber: trimmed.toUpperCase() };

  const document = await OrderModel.findOne(query).exec();
  return document ? toPublicOrder(document) : null;
}

/**
 * Finds an order by its identifier (either MongoDB _id or orderNumber)
 * regardless of user (used by staff or system).
 */
export async function findOrderByIdOrNumber(
  idOrOrderNumber,
) {
  const trimmed = idOrOrderNumber.trim();
  const query = Types.ObjectId.isValid(trimmed)
    ? { $or: [{ _id: new Types.ObjectId(trimmed) }, { orderNumber: trimmed.toUpperCase() }] }
    : { orderNumber: trimmed.toUpperCase() };

  return OrderModel.findOne(query).exec();
}

/** Lists orders for a customer with pagination and sorting. */
export async function listCustomerOrders(
  userId,
  page,
  limit,
  sort = 'desc',
) {
  const skip = (page - 1) * limit;
  const sortDirection = sort === 'asc' ? 1 : -1;

  const [documents, total] = await Promise.all([
    OrderModel.find({ userId })
      .sort({ createdAt: sortDirection })
      .skip(skip)
      .limit(limit)
      .exec(),
    OrderModel.countDocuments({ userId }).exec(),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    orders: documents.map(toPublicOrder),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/** Lists orders for staff with pagination, filtering and search. */
export async function listStaffOrders(options) {
  const { page, limit, status, search } = options;
  const filter = {};

  if (status) {
    filter.status = status;
  }

  if (search && search.trim().length > 0) {
    const term = search.trim();
    filter.$or = [
      { orderNumber: { $regex: term, $options: 'i' } },
      { 'deliveryAddress.fullName': { $regex: term, $options: 'i' } },
      { 'deliveryAddress.phone': { $regex: term, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [documents, total] = await Promise.all([
    OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec(),
    OrderModel.countDocuments(filter).exec(),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    orders: documents.map(toPublicOrder),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    filters: {
      ...(status ? { status } : {}),
      ...(search ? { search } : {}),
    },
  };
}

/**
 * Restores inventory for an order if not already restored.
 * Uses atomic conditional check to prevent double restoration.
 */
async function restoreInventorySafely(orderDoc, session) {
  // Check atomically if inventory was already restored or if order is not eligible
  const fresh = await OrderModel.findOne({
    _id: orderDoc._id,
    inventoryRestored: { $ne: true },
  }).session(session ?? null).exec();

  if (!fresh) {
    return false; // Already restored or doesn't exist
  }

  // Restore medicine stocks
  for (const item of orderDoc.items) {
    await Medicine.updateOne(
      { _id: item.medicineId },
      { $inc: { stock: item.quantity } },
      session ? { session } : {},
    ).exec();
  }

  // Mark inventory as restored
  fresh.inventoryRestored = true;
  fresh.inventoryRestoredAt = new Date();
  await fresh.save({ session });

  return true;
}

/**
 * Cancels an order by a customer.
 */
export async function cancelCustomerOrder(
  userId,
  idOrOrderNumber,
  reason,
) {
  const orderDoc = await findOrderByIdOrNumber(idOrOrderNumber);

  if (!orderDoc || orderDoc.userId.toString() !== userId) {
    throw new ApiError(404, 'ORDER_NOT_FOUND', 'The order could not be found.');
  }

  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(orderDoc.status)) {
    throw new ApiError(
      409,
      'ORDER_CANNOT_BE_CANCELLED',
      `An order in status "${orderDoc.status}" cannot be cancelled by the customer.`,
    );
  }

  const executeCancellation = async (sess) => {
    // 1. Restore stock safely if not already done
    await restoreInventorySafely(orderDoc, sess);

    // 2. Transition status
    const now = new Date();
    orderDoc.status = ORDER_STATUSES.CANCELLED;
    orderDoc.cancellationReason = reason || 'Cancelled by customer';
    orderDoc.cancelledAt = now;
    orderDoc.statusHistory.push({
      status: ORDER_STATUSES.CANCELLED,
      changedAt: now,
      changedBy: new Types.ObjectId(userId),
      changedByRole: USER_ROLES.CUSTOMER,
      note: reason || 'Cancelled by customer',
    });

    await orderDoc.save({ session: sess });
    return orderDoc;
  };

  if (await supportsTransactions()) {
    const session = await mongoose.startSession();
    try {
      let updated;
      await session.withTransaction(async () => {
        updated = await executeCancellation(session);
      });
      await session.endSession();
      return toPublicOrder(updated);
    } catch (err) {
      await session.endSession();
      throw err;
    }
  }

  const updated = await executeCancellation();
  return toPublicOrder(updated);
}

/**
 * Transitions order status by staff (admin or pharmacist).
 */
export async function transitionOrderStatus(options) {
  const { idOrOrderNumber, targetStatus, staffUser, note } = options;
  const orderDoc = await findOrderByIdOrNumber(idOrOrderNumber);

  if (!orderDoc) {
    throw new ApiError(404, 'ORDER_NOT_FOUND', 'The order could not be found.');
  }

  const currentStatus = orderDoc.status;

  if (currentStatus === targetStatus) {
    return toPublicOrder(orderDoc);
  }

  const isAllowed = canRoleTransitionOrderStatus(staffUser.role, currentStatus, targetStatus);
  if (!isAllowed) {
    throw new ApiError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Cannot transition order from "${currentStatus}" to "${targetStatus}" as ${staffUser.role}.`,
    );
  }

  const executeTransition = async (sess) => {
    // If transitioning to cancelled, restore stock safely
    if (targetStatus === ORDER_STATUSES.CANCELLED) {
      await restoreInventorySafely(orderDoc, sess);
      orderDoc.cancellationReason = note || `Cancelled by ${staffUser.role} (${staffUser.name})`;
      orderDoc.cancelledAt = new Date();
    }

    const now = new Date();
    orderDoc.status = targetStatus;
    orderDoc.statusHistory.push({
      status: targetStatus,
      changedAt: now,
      changedBy: new Types.ObjectId(staffUser.id),
      changedByName: staffUser.name,
      changedByRole: staffUser.role,
      note,
    });

    await orderDoc.save({ session: sess });
    return orderDoc;
  };

  if (await supportsTransactions()) {
    const session = await mongoose.startSession();
    try {
      let updated;
      await session.withTransaction(async () => {
        updated = await executeTransition(session);
      });
      await session.endSession();
      return toPublicOrder(updated);
    } catch (err) {
      await session.endSession();
      throw err;
    }
  }

  const updated = await executeTransition();
  return toPublicOrder(updated);
}

/**
 * Reads the order of a checkout that was already placed.
 *
 * The idempotency key is unique in the collection, so a repeated checkout
 * finds the order that exists instead of creating a second one.
 */
export async function findOrderByIdempotencyKey(
  userId,
  idempotencyKey,
) {
  const document = await OrderModel.findOne({ userId, idempotencyKey }).exec();

  return document ? toPublicOrder(document) : null;
}

/** Fails when the order could not be found. */
export function assertOrderFound(order) {
  if (!order) {
    throw new ApiError(404, 'ORDER_NOT_FOUND', 'The order could not be found.');
  }

  return order;
}
