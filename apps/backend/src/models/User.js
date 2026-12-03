import mongoose, { Schema, model } from 'mongoose';

import { USER_ROLE_VALUES } from '@medicare/shared';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{5,18}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{2,9}$/;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [80, 'Name must be at most 80 characters long'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email address must be at most 254 characters long'],
      validate: {
        validator: (value) => EMAIL_PATTERN.test(value),
        message: 'Email address must be a valid address',
      },
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, 'Phone number must be at most 20 characters long'],
      validate: {
        validator: (value) => PHONE_PATTERN.test(value),
        message: 'Phone number must contain 6 to 19 digits',
      },
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      enum: {
        values: [...USER_ROLE_VALUES],
        message: 'Role must be one of customer, pharmacist or admin',
      },
      default: 'customer',
    },
    isActive: {
      type: Boolean,
      required: [true, 'The account status must be stated explicitly'],
      default: true,
    },
    deliveryAddress: {
      type: new Schema(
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
      ),
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'users',
  },
);

/**
 * Unique index on the normalised email address.
 *
 * The index is what actually stops two accounts from sharing an address. The
 * service layer catches the duplicate key error and turns it into a clear
 * 409 response.
 */
userSchema.index({ email: 1 }, { unique: true, name: 'user_email_unique' });

/**
 * The registered model.
 *
 * Re-using an already compiled model keeps hot reloads and repeated test
 * imports from triggering a Mongoose OverwriteModelError.
 */
export const User =
  (mongoose.models.User) ?? model('User', userSchema);
