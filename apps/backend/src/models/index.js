import { AuthSession } from './AuthSession.js';
import { Cart } from './Cart.js';
import { Medicine } from './Medicine.js';
import { Order } from './Order.js';
import { Prescription } from './Prescription.js';
import { Review } from './Review.js';
import { User } from './User.js';

/** Every model the API owns. */
export const models = {
  AuthSession,
  Cart,
  Medicine,
  Order,
  Prescription,
  Review,
  User,
};

/**
 * Creates the indexes of every registered model.
 *
 * The Mongoose connection is opened with autoIndex disabled, so indexes are
 * created explicitly and deterministically on every boot.
 */
export async function ensureIndexes() {
  await Promise.all(Object.values(models).map((model) => model.createIndexes()));
}
