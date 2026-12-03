'use client';

import { useEffect, useState } from 'react';
import { Quote, Star } from 'lucide-react';

import { REVIEW_LIMITS, USER_ROLES } from '@medicare/shared';

import { listReviews, submitReview } from '../../lib/reviewsClient';
import { useAuth } from '../auth/AuthContext';
import { useAuthPrompt } from '../auth/AuthPromptContext';

const STAR_VALUES = [1, 2, 3, 4, 5];

function fromReview(review) {
  return {
    key: review.id,
    rating: review.rating,
    text: review.comment,
    name: review.authorName,
    role: 'Verified customer',
    initial: review.authorName.charAt(0),
  };
}

function fromSample(sample) {
  return {
    key: 'sample-' + sample.id,
    rating: REVIEW_LIMITS.MAX_RATING,
    text: sample.quote,
    name: sample.name,
    role: sample.role,
    initial: sample.role.charAt(0),
  };
}

/** The stars of one card, filled up to its rating. */
function ReviewStars({ rating }) {
  return (
    <span
      className="mc-testimonial__stars"
      role="img"
      aria-label={`Rated ${rating} out of ${REVIEW_LIMITS.MAX_RATING}`}
    >
      {STAR_VALUES.map((star) => (
        <Star
          key={star}
          size={16}
          aria-hidden="true"
          className={star <= rating ? undefined : 'mc-star--empty'}
        />
      ))}
    </span>
  );
}

/**
 * The single row of testimonial cards plus the way to write a review. Same
 * markup as apps/react-app/src/components/home/CustomerReviews.jsx.
 *
 * Real customer reviews take the place of the sample testimonials, newest
 * first, so the row always has the same number of cards and the samples
 * disappear as real reviews arrive. The server render shows the samples; a
 * failed load keeps them, so the home page never breaks.
 */
export function CustomerReviews({ samples }) {
  const { status, user } = useAuth();
  const { openAuthPrompt } = useAuthPrompt();
  const [reviews, setReviews] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    listReviews(controller.signal)
      .then(setReviews)
      .catch(() => {
        // Aborted or unavailable: the samples stay in place.
      });

    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    if (rating < REVIEW_LIMITS.MIN_RATING) {
      setError('Please choose a star rating.');
      return;
    }

    if (comment.trim().length < REVIEW_LIMITS.MIN_COMMENT_LENGTH) {
      setError(`Please write at least ${REVIEW_LIMITS.MIN_COMMENT_LENGTH} characters.`);
      return;
    }

    setIsSaving(true);

    try {
      const saved = await submitReview({ rating, comment: comment.trim() });

      setReviews((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      setRating(0);
      setComment('');
      setIsFormOpen(false);
      setSuccess('Thank you! Your review is now live.');
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Your review could not be saved.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isCustomer = status === 'authenticated' && user?.role === USER_ROLES.CUSTOMER;
  const cards = [...reviews.map(fromReview), ...samples.map(fromSample)].slice(
    0,
    REVIEW_LIMITS.LIST_LIMIT,
  );

  return (
    <>
      <ul className="mc-testimonials">
        {cards.map((item) => (
          <li className="mc-testimonial" key={item.key}>
            <Quote className="mc-testimonial__quote-icon" size={40} aria-hidden="true" />
            <ReviewStars rating={item.rating} />
            <blockquote className="mc-testimonial__text">{item.text}</blockquote>
            <span className="mc-testimonial__author">
              <span className="mc-testimonial__avatar" aria-hidden="true">
                {item.initial}
              </span>
              <span>
                <span className="mc-testimonial__name">{item.name}</span>
                <span className="mc-testimonial__role">{item.role}</span>
              </span>
            </span>
          </li>
        ))}
      </ul>

      {status === 'anonymous' ? (
        <div className="mc-reviews__cta">
          <span>Ordered from MediCare+?</span>
          <button
            type="button"
            className="mc-btn mc-btn--secondary mc-btn--sm"
            onClick={() => openAuthPrompt({ message: 'Sign in to write a review.' })}
          >
            <span className="mc-btn__label">Sign in to write a review</span>
          </button>
        </div>
      ) : null}

      {isCustomer ? (
        <div className="mc-reviews__cta">
          {success ? <span role="status">{success}</span> : <span>Ordered from MediCare+?</span>}
          <button
            type="button"
            className="mc-btn mc-btn--secondary mc-btn--sm"
            aria-expanded={isFormOpen}
            aria-controls="review-form"
            onClick={() => {
              setIsFormOpen((open) => !open);
              setSuccess(null);
            }}
          >
            <span className="mc-btn__label">{isFormOpen ? 'Cancel' : 'Write a review'}</span>
          </button>
        </div>
      ) : null}

      {isCustomer && isFormOpen ? (
        <div className="mc-review-form" id="review-form">
          <form className="mc-form" onSubmit={handleSubmit} noValidate>
            <fieldset className="mc-form-field">
              <legend className="mc-form-field__label">Your rating</legend>
              <div className="mc-rating-input">
                {STAR_VALUES.map((star) => (
                  <label key={star}>
                    <input
                      className="mc-rating-input__radio"
                      type="radio"
                      name="review-rating"
                      value={star}
                      checked={rating === star}
                      onChange={() => setRating(star)}
                      disabled={isSaving}
                      aria-label={`${star} star${star === 1 ? '' : 's'}`}
                    />
                    <span className="mc-rating-input__star" data-active={star <= rating}>
                      <Star size={24} aria-hidden="true" />
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mc-form-field">
              <label className="mc-form-field__label" htmlFor="review-comment">
                Your review
              </label>
              <textarea
                id="review-comment"
                className="mc-textarea"
                rows={3}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={REVIEW_LIMITS.MAX_COMMENT_LENGTH}
                disabled={isSaving}
                placeholder="How was your order, delivery or pharmacist support?"
              />
              <span className="mc-form-field__hint">
                Posting again replaces your earlier review.
              </span>
            </div>

            {error ? (
              <p className="mc-alert mc-alert--error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="mc-btn mc-btn--primary mc-btn--md" disabled={isSaving}>
              <span className="mc-btn__label">{isSaving ? 'Posting…' : 'Post review'}</span>
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
