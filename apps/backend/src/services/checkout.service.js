import mongoose from 'mongoose';
import { Types } from 'mongoose';

import {
  CHECKOUT_ISSUES,
  PAYMENT_METHODS,
  PRESCRIPTION_READINESS,
  SHIPPING_CHARGE,
} from '@medicare/shared';

import { supportsTransactions } from '../config/database.js';
import { Medicine } from '../models/Medicine.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { buildCartPayload, clearCartInSession, findCart } from './cart.service.js';
import { isDuplicateKeyError } from './auth.service.js';
import {
  createOrder,
  findOrderByIdempotencyKey,
  generateOrderNumber,
} from './order.service.js';
import {
  createPaymentPlan,
  createRazorpayGatewayOrder,
  isRazorpayConfigured,
  listSupportedPaymentMethods,
  verifyRazorpayCheckoutPayment,
} from './payment.service.js';
import { readPrescriptionState } from './prescriptionAccess.service.js';

/** Reads the delivery address that is stored on the account. */
async function readStoredAddress(userId) {
  const user = await User.findById(userId).exec();
  const address = user?.deliveryAddress;

  if (!address) {
    return null;
  }

  return {
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2 ?? null,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
  };
}

/**
 * Reads the lines of the cart of a customer with the live catalogue data.
 */
async function readCheckoutLines(userId) {
  const cart = await findCart(userId);
  const payload = await buildCartPayload(cart);

  const medicines = await Medicine.find({
    _id: { $in: payload.items.map((item) => item.medicineId) },
  }).exec();

  const byId = new Map(medicines.map((medicine) => [medicine._id.toString(), medicine]));
  const lines = [];

  for (const item of payload.items) {
    const medicine = byId.get(item.medicineId);

    if (!medicine) {
      continue;
    }

    lines.push({ medicine, quantity: item.quantity, prescriptionId: null });
  }

  return lines;
}

/**
 * Allocates the approved prescriptions of a customer to the prescription
 * medicine lines of the cart.
 *
 * The prescription of Module 4 carries no reference to a medicine, so the
 * schema cannot answer the question "which prescription covers this
 * medicine". The safest supported rule is therefore a strict one: every
 * prescription medicine of the cart needs its own approved prescription, and
 * a prescription that is still waiting for a review or that was rejected
 * never covers anything.
 *
 * A later module has to add the missing link (a medicine reference on the
 * prescription or a join collection) before one prescription may cover
 * several medicines.
 */
async function allocatePrescriptions(
  userId,
  lines,
) {
  const state = await readPrescriptionState(userId);
  const prescriptionLines = lines.filter((line) => line.medicine.requiresPrescription);

  prescriptionLines.forEach((line, index) => {
    const approvedId = state.approvedIds[index];

    line.prescriptionId = approvedId ? new Types.ObjectId(approvedId) : null;
  });

  return {
    approved: state.approvedIds.length,
    pending: state.pendingCount,
    rejected: state.rejectedCount,
  };
}

/**
 * Builds the summary of the checkout of a customer.
 *
 * Every number in the summary is calculated by the API from the current
 * catalogue, so the interface can never show a total that the server would
 * not accept.
 */
export async function buildCheckoutSummary(userId) {
  const cart = await findCart(userId);
  const payload = await buildCartPayload(cart);
  const prescriptionState = await readPrescriptionState(userId);

  const prescriptionLines = payload.items.filter((item) => item.requiresPrescription);
  const issues = [];

  if (payload.items.length === 0) {
    issues.push({
      code: CHECKOUT_ISSUES.EMPTY_CART,
      message: 'Your cart is empty. Add a medicine before you check out.',
      medicineId: null,
    });
  }

  for (const item of payload.items) {
    if (!item.available) {
      issues.push({
        code: CHECKOUT_ISSUES.MEDICINE_UNAVAILABLE,
        message: item.name + ' is no longer available in the catalogue.',
        medicineId: item.medicineId,
      });
      continue;
    }

    if (item.stock < item.quantity) {
      issues.push({
        code: CHECKOUT_ISSUES.INSUFFICIENT_STOCK,
        message:
          'Only ' +
          item.stock +
          ' unit(s) of ' +
          item.name +
          ' are left. Please change the quantity.',
        medicineId: item.medicineId,
      });
    }
  }

  if (prescriptionLines.length > prescriptionState.approvedIds.length) {
    issues.push({
      code: CHECKOUT_ISSUES.PRESCRIPTION_REQUIRED,
      message:
        'Every prescription medicine needs its own approved prescription. You have ' +
        prescriptionState.approvedIds.length +
        ' approved prescription(s) for ' +
        prescriptionLines.length +
        ' prescription medicine(s).',
      medicineId: null,
    });
  }

  let remainingApproved = prescriptionState.approvedIds.length;

  const items = payload.items.map((item) => {
    let prescriptionReadiness = PRESCRIPTION_READINESS.NOT_REQUIRED;

    if (item.requiresPrescription) {
      if (remainingApproved > 0) {
        prescriptionReadiness = PRESCRIPTION_READINESS.APPROVED;
        remainingApproved -= 1;
      } else {
        prescriptionReadiness = PRESCRIPTION_READINESS.MISSING;
      }
    }

    return { ...item, prescriptionReadiness };
  });

  return {
    items,
    totals: payload.totals,
    deliveryAddress: await readStoredAddress(userId),
    paymentMethods: listSupportedPaymentMethods(),
    razorpayConfigured: isRazorpayConfigured(),
    approvedPrescriptionCount: prescriptionState.approvedIds.length,
    prescriptionItemCount: prescriptionLines.length,
    issues,
    canCheckout: issues.length === 0 && items.length > 0,
  };
}

/**
 * Validates the cart of a customer and builds the plan of the order.
 *
 * Every check happens here, on the server: the medicine has to be active,
 * the stock has to be sufficient and a prescription medicine has to be
 * covered by an approved prescription of the same customer.
 */
async function buildCheckoutPlan(userId) {
  const lines = await readCheckoutLines(userId);

  if (lines.length === 0) {
    throw new ApiError(
      400,
      CHECKOUT_ISSUES.EMPTY_CART,
      'Your cart is empty. Add a medicine before you check out.',
    );
  }

  for (const line of lines) {
    if (!line.medicine.isActive) {
      throw new ApiError(
        409,
        CHECKOUT_ISSUES.MEDICINE_UNAVAILABLE,
        line.medicine.name + ' is no longer available in the catalogue.',
      );
    }

    if (line.medicine.stock < line.quantity) {
      throw new ApiError(
        409,
        CHECKOUT_ISSUES.INSUFFICIENT_STOCK,
        'Only ' +
          line.medicine.stock +
          ' unit(s) of ' +
          line.medicine.name +
          ' are left. Please change the quantity.',
      );
    }
  }

  const prescriptionState = await allocatePrescriptions(userId, lines);
  const prescriptionLines = lines.filter((line) => line.medicine.requiresPrescription);

  if (prescriptionLines.length > prescriptionState.approved) {
    throw new ApiError(
      409,
      CHECKOUT_ISSUES.PRESCRIPTION_REQUIRED,
      'Every prescription medicine needs its own approved prescription. You have ' +
        prescriptionState.approved +
        ' approved prescription(s) for ' +
        prescriptionLines.length +
        ' prescription medicine(s).',
    );
  }

  const subtotal = lines.reduce((total, line) => total + line.medicine.price * line.quantity, 0);

  return {
    lines,
    subtotal,
    shipping: SHIPPING_CHARGE,
    total: subtotal + SHIPPING_CHARGE,
  };
}

/**
 * Takes the ordered units out of the stock.
 *
 * Every line is decremented with a conditional update, so two concurrent
 * checkouts can never take the same unit twice: the second update finds no
 * document and the checkout is refused.
 */
async function reserveStock(lines, session) {
  const reserved = [];

  try {
    for (const line of lines) {
      const updated = await Medicine.findOneAndUpdate(
        {
          _id: line.medicine._id,
          isActive: true,
          stock: { $gte: line.quantity },
        },
        { $inc: { stock: -line.quantity } },
        { new: true, ...(session ? { session } : {}) },
      ).exec();

      if (!updated) {
        throw new ApiError(
          409,
          CHECKOUT_ISSUES.INSUFFICIENT_STOCK,
          'Only ' +
            line.medicine.stock +
            ' unit(s) of ' +
            line.medicine.name +
            ' are left. Please change the quantity.',
        );
      }

      reserved.push(line);
    }
  } catch (error) {
    await releaseStock(reserved, session);
    throw error;
  }
}

/**
 * Gives the reserved units back to the stock.
 *
 * The function is the compensation of the reservation. It runs when the
 * order could not be created, so a failed checkout never leaves the
 * inventory of the pharmacy lower than it was.
 */
async function releaseStock(lines, session) {
  for (const line of lines) {
    await Medicine.updateOne(
      { _id: line.medicine._id },
      { $inc: { stock: line.quantity } },
      session ? { session } : {},
    ).exec();
  }
}

/**
 * Creates the order and empties the cart.
 *
 * The cart is only emptied when the order really exists, so a failed
 * checkout leaves the cart of the customer untouched.
 */
async function executeCheckout(
  userId,
  plan,
  input,
  session,
) {
  await reserveStock(plan.lines, session);

  try {
    const payment = createPaymentPlan(input.paymentMethod, input.paymentReference);
    const items = plan.lines.map((line) => ({
      medicineId: line.medicine._id,
      name: line.medicine.name,
      brand: line.medicine.brand,
      slug: line.medicine.slug,
      price: line.medicine.price,
      quantity: line.quantity,
      lineTotal: line.medicine.price * line.quantity,
      requiresPrescription: line.medicine.requiresPrescription,
      prescriptionId: line.prescriptionId,
    }));

    const order = await createOrder(
      {
        userId,
        orderNumber: generateOrderNumber(),
        items,
        deliveryAddress: input.deliveryAddress,
        subtotal: plan.subtotal,
        shipping: plan.shipping,
        total: plan.total,
        paymentMethod: payment.method,
        paymentStatus: payment.status,
        paymentReference: payment.reference,
        ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      },
      session,
    );

    await clearCartInSession(userId, session);

    await User.updateOne(
      { _id: userId },
      {
        $set: {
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
        },
      },
      session ? { session } : {},
    ).exec();

    return order;
  } catch (error) {
    await releaseStock(plan.lines, session);
    throw error;
  }
}

/**
 * Initiates a Razorpay order after verifying the cart, stock, and prescription rules.
 */
export async function createRazorpayOrderForCheckout(
  userId,
  deliveryAddress,
) {
  const plan = await buildCheckoutPlan(userId);
  const user = await User.findById(userId).select('name email phone').lean().exec();
  const gatewayOrder = await createRazorpayGatewayOrder({
    amountInr: plan.total,
    userId,
  });

  return {
    ...gatewayOrder,
    customerName: deliveryAddress.fullName || user?.name || 'Customer',
    customerEmail: user?.email ?? '',
    customerPhone: deliveryAddress.phone || user?.phone || '',
  };
}

/**
 * Places the order of a customer.
 *
 * The stock reservation, the order and the emptying of the cart run in one
 * transaction when the deployment supports it. A standalone mongod does not
 * support transactions, so the checkout falls back to the compensating
 * path there: a failed reservation or a failed order gives the reserved
 * units back to the stock.
 */
export async function placeOrder(input) {
  if (input.idempotencyKey) {
    const existing = await findOrderByIdempotencyKey(input.userId, input.idempotencyKey);

    if (existing) {
      return { order: existing, duplicate: true };
    }
  }

  const plan = await buildCheckoutPlan(input.userId);
  let verifiedPaymentReference = input.paymentReference;

  if (input.paymentMethod === PAYMENT_METHODS.RAZORPAY) {
    if (!input.razorpay) {
      throw new ApiError(
        400,
        'PAYMENT_VERIFICATION_REQUIRED',
        'Razorpay payment verification details are required.',
      );
    }

    const verified = await verifyRazorpayCheckoutPayment({
      verification: input.razorpay,
      expectedAmountInr: plan.total,
      userId: input.userId,
    });
    verifiedPaymentReference = verified.paymentReference;
  }

  const checkoutInput = {
    ...input,
    ...(verifiedPaymentReference ? { paymentReference: verifiedPaymentReference } : {}),
  };

  try {
    if (await supportsTransactions()) {
      const session = await mongoose.startSession();

      try {
        let order;

        await session.withTransaction(async () => {
          order = await executeCheckout(input.userId, plan, checkoutInput, session);
        });

        await session.endSession();

        return { order: order, duplicate: false };
      } catch (error) {
        await session.endSession();
        throw error;
      }
    }

    const order = await executeCheckout(input.userId, plan, checkoutInput);

    return { order, duplicate: false };
  } catch (error) {
    // Two concurrent checkouts with the same idempotency key: the first one
    // created the order, so the second one answers with it instead of
    // creating a second order.
    if (isDuplicateKeyError(error) && input.idempotencyKey) {
      const existing = await findOrderByIdempotencyKey(input.userId, input.idempotencyKey);

      if (existing) {
        return { order: existing, duplicate: true };
      }
    }

    throw error;
  }
}
