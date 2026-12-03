import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { LOCAL_FRONTEND_ORIGINS } from '@medicare/shared';

import { createApp } from '../src/app.js';

process.env.NODE_ENV = 'test';

const app = createApp();

describe('CORS policy', () => {
  it('answers every local front end', async () => {
    for (const origin of Object.values(LOCAL_FRONTEND_ORIGINS)) {
      const response = await request(app).get('/api/health').set('Origin', origin);

      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBe(origin);
      expect(response.headers['access-control-allow-credentials']).toBe('true');
    }
  });

  it('answers requests without an origin', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
  });

  it('does not answer an unknown origin', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://example.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
