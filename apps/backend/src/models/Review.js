import mongoose, { Schema, model } from 'mongoose';

import { REVIEW_LIMITS } from '@medicare/shared';

const reviewSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'The author of the review is required'],
    },
    authorName: {
      type: String,
      required: [true, 'The display name of the author is required'],
      trim: true,
      maxlength: 80,
    },
    rating: {
      type: Number,
      required: [true, 'The rating is required'],
      min: REVIEW_LIMITS.MIN_RATING,
      max: REVIEW_LIMITS.MAX_RATING,
      validate: {
        validator: (value) => Number.isInteger(value),
        message: 'The rating must be a whole number',
      },
    },
    comment: {
      type: String,
      required: [true, 'The review text is required'],
      trim: true,
      minlength: REVIEW_LIMITS.MIN_COMMENT_LENGTH,
      maxlength: REVIEW_LIMITS.MAX_COMMENT_LENGTH,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews',
  },
);

// One review per customer: writing again updates the existing review, which
// keeps a single account from flooding the home page.
reviewSchema.index({ userId: 1 }, { unique: true, name: 'review_user_unique' });
// The home page lists the newest reviews first.
reviewSchema.index({ createdAt: -1 }, { name: 'review_created_at' });

export const Review =
  (mongoose.models.Review) ??
  model('Review', reviewSchema);
