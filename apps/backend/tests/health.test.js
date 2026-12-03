import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';

process.env.NODE_ENV = 'test';

const app = createApp();

describe('GET /api/health', () => {
  let response;

  beforeAll(async () => {
    response = await request(app).get('/api/health');
  });

  it('responds with 200 and the service status', () => {
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.service).toBe('medicare-backend');
    expect(typeof response.body.data.uptimeSeconds).toBe('number');
  });

  it('responds with the shared response envelope', () => {
    expect(response.body.meta.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe('GET /api/health/db', () => {
  it('reports the real database connection state without credentials', async () => {
    const response = await request(app).get('/api/health/db');

    expect([200, 503]).toContain(response.status);
    expect(response.body.data.database.connected).toBe(false);
    expect(response.body.data.database.state).toBe('disconnected');
    expect(JSON.stringify(response.body)).not.toMatch(/mongodb(\+srv)?:\/\/[^"]*:[^"]*@/);
  });
});

describe('unknown routes', () => {
  it('returns a 404 error envelope', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
