import { createRequire } from 'node:module';
import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const app = require('../../app.js');
const db = require('../../config/database.js');

afterEach(() => vi.restoreAllMocks());

it('GET /health memberi X-Request-Id', async () => {
  const res = await request(app).get('/health').expect(200, { status: 'ok' });
  expect(res.headers['x-request-id']).toMatch(/^req-/);
});

it('GET /ready 503 jika database mati', async () => {
  vi.spyOn(db, 'authenticate').mockRejectedValue(new Error('mati'));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await request(app).get('/ready').expect(503);
});

it('GET /api/metrics berisi ringkasan', async () => {
  await request(app).get('/health');
  const { body } = await request(app).get('/api/metrics').expect(200);
  expect(body.total_requests).toBeGreaterThan(0);
  expect(body.response_time_ms).toHaveProperty('p99');
});
