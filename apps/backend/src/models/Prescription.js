import mongoose, { Schema, model } from 'mongoose';

import { PRESCRIPTION_FILE_TYPE_VALUES, PRESCRIPTION_STATUS_VALUES } from '@medicare/shared';

const FILE_KEY_PATTERN = /^prescriptions\/\d{4}\/\d{2}\/[a-f0-9]{48}\.(pdf|jpg|jpeg|png)$/;

const prescriptionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'The prescription must belong to a customer'],
      index: true,
    },
    fileKey: {
      type: String,
      required: [true, 'The storage identifier is required'],
      validate: {
        validator: (value) => FILE_KEY_PATTERN.test(value),
        message: 'The storage identifier is not a valid prescription key',
      },
    },
    originalFileName: {
      type: String,
      required: [true, 'The original file name is required'],
      trim: true,
      maxlength: [180, 'The original file name must be at most 180 characters long'],
    },
    mimeType: {
      type: String,
      required: [true, 'The MIME type is required'],
      enum: {
        values: [...PRESCRIPTION_FILE_TYPE_VALUES],
        message: 'The MIME type must be one of the supported prescription formats',
      },
    },
    fileSize: {
      type: Number,
      required: [true, 'The file size is required'],
      min: [1, 'The file size must be at least 1 byte'],
      max: [50 * 1024 * 1024, 'The file size must be 50 MB or lower'],
      validate: {
        validator: (value) => Number.isFinite(value),
        message: 'The file size must be a finite number',
      },
    },
    status: {
      type: String,
      required: [true, 'The status is required'],
      enum: {
        values: [...PRESCRIPTION_STATUS_VALUES],
        message: 'The status must be one of pending, approved or rejected',
      },
      default: 'pending',
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [600, 'The rejection reason must be at most 600 characters long'],
    },
    replacesPrescriptionId: {
      type: Schema.Types.ObjectId,
      ref: 'Prescription',
    },
    reviews: {
      type: [
        new Schema(
          {
            decision: {
              type: String,
              required: [true, 'The decision is required'],
              enum: {
                values: ['approve', 'reject'],
                message: 'The decision must be approve or reject',
              },
            },
            reviewedBy: {
              type: Schema.Types.ObjectId,
              ref: 'User',
              required: [true, 'The reviewer is required'],
            },
            reviewedByName: {
              type: String,
              required: [true, 'The reviewer name is required'],
              trim: true,
              maxlength: [80, 'The reviewer name must be at most 80 characters long'],
            },
            reviewedAt: {
              type: Date,
              required: [true, 'The review timestamp is required'],
            },
            rejectionReason: {
              type: String,
              trim: true,
              maxlength: [600, 'The rejection reason must be at most 600 characters long'],
            },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'prescriptions',
  },
);

/**
 * Cross-field validation of the review outcome.
 *
 * A rejection always carries a reason and an approval never keeps an old
 * one, so the record can never contradict itself.
 */
prescriptionSchema.pre('validate', function () {
  if (this.status === 'rejected' && !this.rejectionReason) {
    this.invalidate('rejectionReason', 'A rejected prescription must carry a reason');
  }

  if (this.status === 'approved' && this.rejectionReason) {
    this.invalidate('rejectionReason', 'An approved prescription must not carry a reason');
  }

  if (this.status === 'pending' && (this.reviewedBy || this.reviewedAt)) {
    this.invalidate('reviewedAt', 'A pending prescription must not carry a review');
  }
});

/**
 * Indexes.
 *
 * The customer history is read newest first for one user, and the review
 * queue is read for one status, so both queries have a matching index.
 */
prescriptionSchema.index({ userId: 1, createdAt: -1 }, { name: 'prescription_user_created' });
prescriptionSchema.index({ status: 1, createdAt: -1 }, { name: 'prescription_status_created' });
prescriptionSchema.index({ userId: 1, status: 1 }, { name: 'prescription_user_status' });

/**
 * A storage identifier addresses exactly one document.
 */
prescriptionSchema.index({ fileKey: 1 }, { unique: true, name: 'prescription_file_key_unique' });

/**
 * The registered model.
 *
 * Re-using an already compiled model keeps hot reloads and repeated test
 * imports from triggering a Mongoose OverwriteModelError.
 */
export const Prescription =
  (mongoose.models.Prescription) ??
  model('Prescription', prescriptionSchema);
