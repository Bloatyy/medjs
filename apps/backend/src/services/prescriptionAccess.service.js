import { PRESCRIPTION_STATUSES } from '@medicare/shared';

import { Prescription } from '../models/Prescription.js';

/**
 * Reads the prescriptions of a customer and groups them by their outcome.
 *
 * Only the prescriptions of the signed-in customer are read: a prescription
 * of somebody else never covers a medicine of this cart.
 */
export async function readPrescriptionState(userId) {
  const prescriptions = await Prescription.find({ userId }).sort({ createdAt: 1 }).exec();

  const approvedIds = [];
  let pendingCount = 0;
  let rejectedCount = 0;

  for (const prescription of prescriptions) {
    if (prescription.status === PRESCRIPTION_STATUSES.APPROVED) {
      approvedIds.push(prescription._id.toString());
      continue;
    }

    if (prescription.status === PRESCRIPTION_STATUSES.PENDING) {
      pendingCount += 1;
      continue;
    }

    rejectedCount += 1;
  }

  return { approvedIds, pendingCount, rejectedCount };
}
