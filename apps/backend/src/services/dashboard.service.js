import { Types } from 'mongoose';
import {
  LOW_STOCK_THRESHOLD,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  USER_ROLES,
  normalizeEmail,
} from '@medicare/shared';

import { User } from '../models/User.js';
import { Medicine as MedicineModel } from '../models/Medicine.js';
import { Order } from '../models/Order.js';
import { Prescription } from '../models/Prescription.js';
import { hashPassword } from './password.service.js';
import { toPublicUser } from './auth.service.js';
import { toPublicMedicine } from './medicine.service.js';
import { ApiError } from '../utils/ApiError.js';

export async function getAdminOverviewMetrics() {
  const [
    totalCustomers,
    totalPharmacists,
    activeMedicines,
    lowStockMedicines,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    pendingPrescriptions,
  ] = await Promise.all([
    User.countDocuments({ role: USER_ROLES.CUSTOMER }),
    User.countDocuments({ role: USER_ROLES.PHARMACIST }),
    MedicineModel.countDocuments({ isActive: true }),
    MedicineModel.countDocuments({ isActive: true, stock: { $lte: LOW_STOCK_THRESHOLD } }),
    Order.countDocuments(),
    Order.countDocuments({ status: { $in: [ORDER_STATUSES.PLACED, ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.PROCESSING] } }),
    Order.countDocuments({ status: ORDER_STATUSES.DELIVERED }),
    Prescription.countDocuments({ status: 'pending' }),
  ]);

  return {
    totalCustomers,
    totalPharmacists,
    activeMedicines,
    lowStockMedicines,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    pendingPrescriptions,
  };
}

export async function listAdminUsersPaginated(
  options = {},
) {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(100, Math.max(1, options.limit || 20));
  const skip = (page - 1) * limit;

  const filter = {};

  if (options.role) {
    filter.role = options.role;
  }

  if (typeof options.isActive === 'boolean') {
    filter.isActive = options.isActive;
  }

  if (options.search) {
    const term = options.search.trim();
    filter.$or = [
      { name: { $regex: term, $options: 'i' } },
      { email: { $regex: term, $options: 'i' } },
    ];
  }

  const [total, userDocs] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    users: userDocs.map(toPublicUser),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    filters: {
      search: options.search,
      role: options.role,
      isActive: options.isActive,
    },
  };
}

export async function createPharmacistAccount(input) {
  const email = normalizeEmail(input.email);

  const existing = await User.findOne({ email }).exec();
  if (existing) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email address already exists.');
  }

  const passwordHash = await hashPassword(input.password);

  const user = new User({
    name: input.name,
    email,
    passwordHash,
    role: USER_ROLES.PHARMACIST,
    phone: input.phone,
    isActive: true,
  });

  await user.save();
  return toPublicUser(user);
}

export async function updateUserActiveStatus(id, isActive) {
  if (!Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_USER_ID', 'Invalid user id.');
  }

  const user = await User.findById(id).exec();
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
  }

  if (user.role === USER_ROLES.ADMIN && !isActive) {
    const adminCount = await User.countDocuments({ role: USER_ROLES.ADMIN, isActive: true });
    if (adminCount <= 1) {
      throw new ApiError(400, 'CANNOT_DEACTIVATE_LAST_ADMIN', 'Cannot deactivate the last active administrator.');
    }
  }

  user.isActive = isActive;
  await user.save();

  return toPublicUser(user);
}

export async function listAdminMedicines(options = {}) {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(100, Math.max(1, options.limit || 20));
  const skip = (page - 1) * limit;

  const filter = {};

  if (options.category) {
    filter.category = options.category;
  }

  if (options.lowStock) {
    filter.stock = { $lte: LOW_STOCK_THRESHOLD };
  }

  if (options.search) {
    const term = options.search.trim();
    filter.$or = [
      { name: { $regex: term, $options: 'i' } },
      { brand: { $regex: term, $options: 'i' } },
      { slug: { $regex: term, $options: 'i' } },
    ];
  }

  const [total, docs] = await Promise.all([
    MedicineModel.countDocuments(filter),
    MedicineModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    medicines: docs.map(toPublicMedicine),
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

export async function createAdminMedicine(input) {
  const slug =
    input.slug ||
    input.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

  const existing = await MedicineModel.findOne({ slug }).exec();
  if (existing) {
    throw new ApiError(409, 'SLUG_TAKEN', `Medicine with slug "${slug}" already exists.`);
  }

  const medicine = new MedicineModel({
    ...input,
    slug,
    isActive: input.isActive ?? true,
    isDemo: false,
  });

  await medicine.save();
  return toPublicMedicine(medicine);
}

export async function updateAdminMedicine(
  id,
  input,
) {
  if (!Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_MEDICINE_ID', 'Invalid medicine id.');
  }

  const medicine = await MedicineModel.findById(id).exec();
  if (!medicine) {
    throw new ApiError(404, 'MEDICINE_NOT_FOUND', 'Medicine not found.');
  }

  if (input.mrp !== undefined && input.price !== undefined) {
    if (input.mrp < input.price) {
      throw new ApiError(400, 'INVALID_PRICE_MRP', 'MRP cannot be lower than price.');
    }
  } else if (input.mrp !== undefined && input.mrp < medicine.price) {
    throw new ApiError(400, 'INVALID_PRICE_MRP', 'MRP cannot be lower than selling price.');
  } else if (input.price !== undefined && medicine.mrp < input.price) {
    throw new ApiError(400, 'INVALID_PRICE_MRP', 'Selling price cannot exceed MRP.');
  }

  Object.assign(medicine, input);
  await medicine.save();

  return toPublicMedicine(medicine);
}

export async function updateMedicineStockAndPrice(
  id,
  payload,
) {
  if (!Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_MEDICINE_ID', 'Invalid medicine id.');
  }

  const medicine = await MedicineModel.findById(id).exec();
  if (!medicine) {
    throw new ApiError(404, 'MEDICINE_NOT_FOUND', 'Medicine not found.');
  }

  if (payload.price !== undefined && payload.mrp !== undefined) {
    if (payload.mrp < payload.price) {
      throw new ApiError(400, 'INVALID_PRICE_MRP', 'MRP cannot be lower than selling price.');
    }
    medicine.price = payload.price;
    medicine.mrp = payload.mrp;
  } else if (payload.price !== undefined) {
    if (payload.price > medicine.mrp) {
      throw new ApiError(400, 'INVALID_PRICE_MRP', 'Selling price cannot exceed MRP.');
    }
    medicine.price = payload.price;
  } else if (payload.mrp !== undefined) {
    if (payload.mrp < medicine.price) {
      throw new ApiError(400, 'INVALID_PRICE_MRP', 'MRP cannot be lower than selling price.');
    }
    medicine.mrp = payload.mrp;
  }

  medicine.stock = payload.stock;
  await medicine.save();

  return toPublicMedicine(medicine);
}

export async function toggleMedicineActiveStatus(id, isActive) {
  if (!Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_MEDICINE_ID', 'Invalid medicine id.');
  }

  const medicine = await MedicineModel.findById(id).exec();
  if (!medicine) {
    throw new ApiError(404, 'MEDICINE_NOT_FOUND', 'Medicine not found.');
  }

  medicine.isActive = isActive;
  await medicine.save();

  return toPublicMedicine(medicine);
}

export async function getAdminReports() {
  const orders = await Order.find().exec();

  const ordersByStatus = {
    [ORDER_STATUSES.PLACED]: 0,
    [ORDER_STATUSES.CONFIRMED]: 0,
    [ORDER_STATUSES.PROCESSING]: 0,
    [ORDER_STATUSES.READY_FOR_DISPATCH]: 0,
    [ORDER_STATUSES.SHIPPED]: 0,
    [ORDER_STATUSES.OUT_FOR_DELIVERY]: 0,
    [ORDER_STATUSES.DELIVERED]: 0,
    [ORDER_STATUSES.CANCELLED]: 0,
  };

  let paidRevenue = 0;
  let unpaidCodRevenue = 0;
  let totalOrderValue = 0;

  const itemSalesMap = new Map();

  for (const order of orders) {
    if (ordersByStatus[order.status] !== undefined) {
      ordersByStatus[order.status]++;
    }

    if (order.status !== ORDER_STATUSES.CANCELLED) {
      totalOrderValue += order.total;

      if (order.paymentStatus === PAYMENT_STATUSES.PAID) {
        paidRevenue += order.total;
      } else {
        unpaidCodRevenue += order.total;
      }

      for (const item of order.items) {
        const medId = item.medicineId.toString();
        const existing = itemSalesMap.get(medId);
        if (existing) {
          existing.totalSold += item.quantity;
          existing.revenue += item.lineTotal;
        } else {
          itemSalesMap.set(medId, {
            medicineId: medId,
            name: item.name,
            brand: item.brand,
            totalSold: item.quantity,
            revenue: item.lineTotal,
          });
        }
      }
    }
  }

  const bestSellers = Array.from(itemSalesMap.values())
    .sort((a, b) => b.totalSold - a.totalSold)
    .slice(0, 5);

  const [activeCount, totalStockAgg, outOfStockCount, lowStockCount] = await Promise.all([
    MedicineModel.countDocuments({ isActive: true }),
    MedicineModel.aggregate([{ $match: { isActive: true } }, { $group: { _id: null, total: { $sum: '$stock' } } }]),
    MedicineModel.countDocuments({ isActive: true, stock: 0 }),
    MedicineModel.countDocuments({ isActive: true, stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
  ]);

  return {
    ordersByStatus,
    revenue: {
      paidRevenue,
      unpaidCodRevenue,
      totalOrderValue,
    },
    inventorySummary: {
      totalActiveItems: activeCount,
      totalStockUnits: totalStockAgg[0]?.total || 0,
      outOfStockCount,
      lowStockCount,
    },
    bestSellers,
  };
}

export async function getPharmacistDashboardOverview() {
  const [
    pendingPrescriptionsCount,
    approvedPrescriptionsCount,
    rejectedPrescriptionsCount,
    processingOrdersCount,
    readyForDispatchOrdersCount,
  ] = await Promise.all([
    Prescription.countDocuments({ status: 'pending' }),
    Prescription.countDocuments({ status: 'approved' }),
    Prescription.countDocuments({ status: 'rejected' }),
    Order.countDocuments({ status: ORDER_STATUSES.PROCESSING }),
    Order.countDocuments({ status: ORDER_STATUSES.READY_FOR_DISPATCH }),
  ]);

  return {
    pendingPrescriptionsCount,
    approvedPrescriptionsCount,
    rejectedPrescriptionsCount,
    processingOrdersCount,
    readyForDispatchOrdersCount,
  };
}
