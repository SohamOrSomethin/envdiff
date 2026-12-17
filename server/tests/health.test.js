import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('Health & Fallback Routes', () => {
  it('GET /api/health returns 200 with standardized payload', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      status: 'ok',
      db: expect.stringMatching(/^(connected|disconnected)$/),
      timestamp: expect.any(String),
    });
  });

  it('GET /api/unknown-route returns 404 in standardized error shape', async () => {
    const res = await request(app).get('/api/unknown-route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Route not found: GET /api/unknown-route',
        details: [],
      },
    });
  });

  it('GET /api/projects/:projectId/diff returns 501 Not Implemented stub', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app).get(`/api/projects/${fakeId}/diff?from=staging&to=prod`);

    expect(res.status).toBe(501);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('TODO_DIFF_ENGINE');
  });
});
