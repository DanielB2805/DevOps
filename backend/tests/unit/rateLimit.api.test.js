import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';

// setup.js replaces the limiters with no-ops. Here we want the real ones.
// A file of its own, so the counter starts at 0 (every test file gets fresh limiters).
vi.unmock('../../src/middleware/rateLimiters.js');

describe('general API rate limit (security check)', () => {
  it('allows 200 requests per minute and IP, then answers 429', async () => {
    // An unknown route passes the limiter and ends in a fast 404, without the database
    const call = () => request(app).get('/api/does-not-exist');

    for (let i = 1; i <= 200; i++) {
      expect((await call()).status).toBe(404);
    }
    const blocked = await call();
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ error: { message: 'Too many requests, please slow down' } });
  });

  it('never limits the health check, which Render calls all the time', async () => {
    const res = await request(app).get('/api/health'); // same IP, limit already used up above
    expect(res.status).toBe(200);
  });
});
