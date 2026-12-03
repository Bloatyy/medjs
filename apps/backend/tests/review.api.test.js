import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/database.js', async (importOriginal) => {
  const actual = await importOriginal();

  return { ...actual, isDatabaseConnected: () => true };
});

vi.mock('../src/services/review.service.js', async (importOriginal) => {
  const actual = await importOriginal();

  return { ...actual, listReviews: vi.fn(), saveReview: vi.fn() };
});

const { createApp } = await import('../src/app.js');
const service = await import('../src/services/review.service.js');
const { createReviewSchema } = await import('../src/validation/reviews.js');

const app = createApp();

const REVIEW = {
  id: '507f1f77bcf86cd799439011',
  authorName: 'Priya S.',
  rating: 5,
  comment: 'Quick delivery and a very helpful pharmacist.',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

beforeEach(() => {
  vi.mocked(service.listReviews).mockReset();
  vi.mocked(service.saveReview).mockReset();
});

describe('GET /api/reviews', () => {
  it('lists the reviews without a session', async () => {
    vi.mocked(service.listReviews).mockResolvedValue([REVIEW]);

    const response = await request(app).get('/api/reviews');

    expect(response.status).toBe(200);
    expect(response.body.data.reviews).toEqual([REVIEW]);
  });
});

describe('POST /api/reviews', () => {
  it('requires a signed-in customer', async () => {
    const response = await request(app)
      .post('/api/reviews')
      .send({ rating: 5, comment: 'Quick delivery and a helpful pharmacist.' });

    expect(response.status).toBe(401);
    expect(service.saveReview).not.toHaveBeenCalled();
  });
});

describe('createReviewSchema', () => {
  it('accepts a whole-star rating and a trimmed comment', () => {
    expect(createReviewSchema.parse({ rating: 4, comment: '  Great service overall.  ' })).toEqual({
      rating: 4,
      comment: 'Great service overall.',
    });
  });

  it('rejects ratings outside 1 to 5 and fractional ratings', () => {
    expect(
      createReviewSchema.safeParse({ rating: 0, comment: 'Great service overall.' }).success,
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ rating: 6, comment: 'Great service overall.' }).success,
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ rating: 4.5, comment: 'Great service overall.' }).success,
    ).toBe(false);
  });

  it('rejects a comment that is too short', () => {
    expect(createReviewSchema.safeParse({ rating: 5, comment: 'Good' }).success).toBe(false);
  });

  it('rejects an author smuggled into the body', () => {
    expect(
      createReviewSchema.safeParse({
        rating: 5,
        comment: 'Great service overall.',
        authorName: 'Someone else',
      }).success,
    ).toBe(false);
  });
});

describe('toReviewerName', () => {
  it('shows the first name and the initial of the last name', () => {
    expect(service.toReviewerName('Priya Sharma')).toBe('Priya S.');
    expect(service.toReviewerName('  Anil  Kumar  Rao ')).toBe('Anil R.');
    expect(service.toReviewerName('Meera')).toBe('Meera');
  });
});
