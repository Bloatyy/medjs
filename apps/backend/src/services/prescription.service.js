import { Types } from 'mongoose';

import { PRESCRIPTION_REVIEW_DECISIONS, PRESCRIPTION_STATUSES } from '@medicare/shared';
import { Prescription as PrescriptionModel } from '../models/Prescription.js';
import { ApiError } from '../utils/ApiError.js';
import { getNotificationService } from './notification.service.js';
import { validatePrescriptionUpload } from './prescriptionUpload.service.js';
import { getPrescriptionStorage } from './storage/index.js';

/** Reads the id of a value that may be an ObjectId or a populated document. */
function readId(value) {
  if (value instanceof Types.ObjectId) {
    return value.toString();
  }

  if (value && typeof value === 'object' && '_id' in value) {
    return String((value)._id);
  }

  return String(value);
}

/** Reads a populated user reference, or null when it is not filled in. */
function readPopulatedUser(value) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value;

  if (!candidate._id || typeof candidate.name !== 'string') {
    return null;
  }

  return {
    _id: candidate._id,
    name: candidate.name,
    email: typeof candidate.email === 'string' ? candidate.email : '',
    phone: typeof candidate.phone === 'string' ? candidate.phone : undefined,
  };
}

/**
 * Converts a stored document into the public representation.
 *
 * The private storage identifier is never copied: it is an internal handle
 * and must not reach a browser.
 */
export function toPrescription(document) {
  const reviewer = readPopulatedUser(document.reviewedBy);

  return {
    id: document._id.toString(),
    userId: readId(document.userId),
    originalFileName: document.originalFileName,
    mimeType: document.mimeType,
    fileSize: document.fileSize,
    status: document.status,
    reviewedBy: reviewer ? reviewer._id.toString() : null,
    reviewedByName: reviewer ? reviewer.name : null,
    reviewedAt: document.reviewedAt ? document.reviewedAt.toISOString() : null,
    rejectionReason: document.rejectionReason ?? null,
    replacesPrescriptionId: document.replacesPrescriptionId
      ? readId(document.replacesPrescriptionId)
      : null,
    reviews: (document.reviews ?? []).map((review) => ({
      decision: review.decision,
      reviewedBy: readId(review.reviewedBy),
      reviewedByName: review.reviewedByName,
      reviewedAt: review.reviewedAt.toISOString(),
      rejectionReason: review.rejectionReason ?? null,
    })),
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

/** Builds the pagination metadata of a page. */
function buildPagination(page, limit, totalItems) {
  const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 0;

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

/** The customer details a reviewer needs. */
function toCustomer(document) {
  const user = readPopulatedUser(document);

  if (!user) {
    return null;
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
  };
}

/**
 * Stores an uploaded document and creates the pending prescription.
 *
 * The document is written to the private storage first and the record is
 * created afterwards. When the record cannot be written, the stored file is
 * removed again, so a failed upload never leaves an orphan behind.
 */
export async function createPrescription(input) {
  const validated = validatePrescriptionUpload(input.upload);
  const userId = toObjectId(input.userId);

  let replacesPrescriptionId;

  if (input.replacesPrescriptionId) {
    replacesPrescriptionId = toObjectId(input.replacesPrescriptionId);

    const original = await PrescriptionModel.findOne({
      _id: replacesPrescriptionId,
      userId,
    }).exec();

    if (!original) {
      throw new ApiError(
        404,
        'PRESCRIPTION_NOT_FOUND',
        'The prescription that should be replaced was not found.',
      );
    }
  }

  const storage = getPrescriptionStorage();
  const stored = await storage.save({
    content: validated.content,
    mimeType: validated.mimeType,
    extension: validated.extension,
  });

  try {
    const document = await PrescriptionModel.create({
      userId,
      fileKey: stored.fileKey,
      originalFileName: validated.originalFileName,
      mimeType: validated.mimeType,
      fileSize: validated.fileSize,
      status: PRESCRIPTION_STATUSES.PENDING,
      ...(replacesPrescriptionId ? { replacesPrescriptionId } : {}),
      reviews: [],
    });

    return toPrescription(document);
  } catch (error) {
    // The document is already in the storage, so a failed record would leave
    // an orphan file behind.
    await storage.remove(stored.fileKey).catch(() => undefined);
    throw error;
  }
}

/**
 * Lists the prescriptions of one customer, newest first.
 */
export async function listMyPrescriptions(
  userId,
  page,
  limit,
) {
  const filter = { userId: toObjectId(userId) };

  const [documents, totalItems] = await Promise.all([
    PrescriptionModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('reviewedBy', 'name email phone')
      .exec(),
    PrescriptionModel.countDocuments(filter).exec(),
  ]);

  return {
    prescriptions: documents.map(toPrescription),
    pagination: buildPagination(page, limit, totalItems),
  };
}

/**
 * Lists the prescriptions of the review queue.
 *
 * The customer details are filled in as well, because a pharmacist needs
 * them to review a prescription.
 */
export async function listPrescriptionQueue(
  status,
  page,
  limit,
) {
  const filter = status ? { status } : {};

  const [documents, totalItems, pendingCount] = await Promise.all([
    PrescriptionModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('userId', 'name email phone')
      .populate('reviewedBy', 'name email phone')
      .exec(),
    PrescriptionModel.countDocuments(filter).exec(),
    PrescriptionModel.countDocuments({ status: PRESCRIPTION_STATUSES.PENDING }).exec(),
  ]);

  return {
    prescriptions: documents.map((document) => ({
      ...toPrescription(document),
      customer: toCustomer(document.userId) ?? {
        id: readId(document.userId),
        name: 'Unknown customer',
        email: '',
        phone: null,
      },
    })),
    pagination: buildPagination(page, limit, totalItems),
    pendingCount,
  };
}

/**
 * Finds a prescription by its id.
 */
export async function findPrescriptionById(id) {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }

  return PrescriptionModel.findById(id).populate('reviewedBy', 'name email phone').exec();
}

/**
 * Finds a prescription of one customer.
 *
 * A prescription of another customer is reported as missing, so the API
 * never confirms that a document somebody else uploaded exists.
 */
export async function findPrescriptionOfUser(
  id,
  userId,
) {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }

  return PrescriptionModel.findOne({ _id: id, userId: toObjectId(userId) })
    .populate('reviewedBy', 'name email phone')
    .exec();
}

/**
 * Records the decision of a reviewer.
 *
 * The update is a compare-and-swap on the pending status, so two reviewers
 * who click at the same moment can never both decide: the second request
 * finds no pending document and is answered with a conflict.
 */
export async function reviewPrescription(input) {
  const reviewerId = toObjectId(input.reviewerId);
  const reviewedAt = new Date();
  const isApproval = input.decision === PRESCRIPTION_REVIEW_DECISIONS.APPROVE;

  // The review outcome has to describe itself: a rejection always carries a
  // reason and an approval never keeps one.
  if (!isApproval && !input.rejectionReason?.trim()) {
    throw new ApiError(
      400,
      'REJECTION_REASON_REQUIRED',
      'A rejection needs a reason the customer can act on.',
    );
  }

  if (isApproval && input.rejectionReason) {
    throw new ApiError(
      400,
      'REJECTION_REASON_NOT_ALLOWED',
      'An approval cannot carry a rejection reason.',
    );
  }

  const update = {
    $set: {
      status: isApproval ? PRESCRIPTION_STATUSES.APPROVED : PRESCRIPTION_STATUSES.REJECTED,
      reviewedBy: reviewerId,
      reviewedAt,
    },
    $push: {
      reviews: {
        decision: input.decision,
        reviewedBy: reviewerId,
        reviewedByName: input.reviewerName,
        reviewedAt,
        ...(isApproval ? {} : { rejectionReason: input.rejectionReason }),
      },
    },
  };

  if (isApproval) {
    // An approval never keeps an old rejection reason.
    update.$unset = { rejectionReason: 1 };
  } else {
    update.$set = { ...update.$set, rejectionReason: input.rejectionReason };
  }

  const document = await PrescriptionModel.findOneAndUpdate(
    { _id: toObjectId(input.id), status: PRESCRIPTION_STATUSES.PENDING },
    update,
    { returnDocument: 'after', runValidators: true },
  )
    .populate('reviewedBy', 'name email phone')
    .exec();

  if (!document) {
    const existing = await PrescriptionModel.findById(input.id).exec();

    if (!existing) {
      throw new ApiError(404, 'PRESCRIPTION_NOT_FOUND', 'The prescription could not be found.');
    }

    throw new ApiError(
      409,
      'PRESCRIPTION_ALREADY_REVIEWED',
      'This prescription was already reviewed and cannot be reviewed again.',
    );
  }

  await getNotificationService().notifyPrescriptionStatusChanged({
    prescriptionId: document._id.toString(),
    userId: readId(document.userId),
    status: document.status,
    rejectionReason: document.rejectionReason ?? null,
    reviewedAt,
  });

  return toPrescription(document);
}

/** Converts an id into an ObjectId. */
function toObjectId(id) {
  if (!Types.ObjectId.isValid(id)) {
    throw new ApiError(
      400,
      'INVALID_PRESCRIPTION_ID',
      'The prescription id must be a valid MongoDB ObjectId.',
    );
  }

  return new Types.ObjectId(id);
}
