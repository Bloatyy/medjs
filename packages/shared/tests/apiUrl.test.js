import { describe, expect, it } from 'vitest';

import { API_PREFIX, buildApiUrl } from '@medicare/shared';

describe('buildApiUrl', () => {
  it('adds the API prefix to a bare origin', () => {
    expect(buildApiUrl('http://localhost:4000', '/auth/csrf')).toBe(
      'http://localhost:4000/api/auth/csrf',
    );
  });

  it('does not add the prefix twice when the base URL already carries it', () => {
    expect(buildApiUrl('http://localhost:4000/api', '/auth/csrf')).toBe(
      'http://localhost:4000/api/auth/csrf',
    );
  });

  it('ignores trailing slashes on the base URL', () => {
    expect(buildApiUrl('http://localhost:4000/', '/auth/csrf')).toBe(
      'http://localhost:4000/api/auth/csrf',
    );
    expect(buildApiUrl('http://localhost:4000/api/', '/auth/csrf')).toBe(
      'http://localhost:4000/api/auth/csrf',
    );
  });

  it('accepts a path without a leading slash', () => {
    expect(buildApiUrl('http://localhost:4000', 'auth/csrf')).toBe(
      'http://localhost:4000/api/auth/csrf',
    );
  });

  it('keeps the query string of a route', () => {
    expect(buildApiUrl('http://localhost:4000', '/medicines?search=aspirin')).toBe(
      'http://localhost:4000/api/medicines?search=aspirin',
    );
  });

  it('falls back to a relative URL when no base URL is configured', () => {
    expect(buildApiUrl(undefined, '/auth/csrf')).toBe(API_PREFIX + '/auth/csrf');
    expect(buildApiUrl('  ', '/auth/csrf')).toBe(API_PREFIX + '/auth/csrf');
  });
});
