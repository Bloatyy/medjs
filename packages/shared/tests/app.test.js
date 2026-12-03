import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CORS_ORIGINS,
  LOCAL_FRONTEND_ORIGINS,
  LOCAL_FRONTEND_PORTS,
} from '../src/constants/app.js';

describe('local front end ports', () => {
  it('keeps the dev server and the preview server apart', () => {
    expect(LOCAL_FRONTEND_PORTS.reactDev).toBe(5173);
    expect(LOCAL_FRONTEND_PORTS.nextDev).toBe(3000);
    expect(LOCAL_FRONTEND_PORTS.reactPreview).toBe(4173);
  });

  it('derives every origin from its port', () => {
    expect(LOCAL_FRONTEND_ORIGINS.reactDev).toBe('http://localhost:5173');
    expect(LOCAL_FRONTEND_ORIGINS.nextDev).toBe('http://localhost:3000');
    expect(LOCAL_FRONTEND_ORIGINS.reactPreview).toBe('http://localhost:4173');
  });
});

describe('DEFAULT_CORS_ORIGINS', () => {
  it('lists every local front end', () => {
    const origins = DEFAULT_CORS_ORIGINS.split(',');

    expect(origins).toHaveLength(Object.values(LOCAL_FRONTEND_ORIGINS).length);

    for (const origin of Object.values(LOCAL_FRONTEND_ORIGINS)) {
      expect(origins).toContain(origin);
    }
  });
});
