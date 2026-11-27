import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { PASSWORD, createUser } from './helpers.js';

// setup.js replaces the limiters with no-ops. Here we want the real ones.
vi.unmock('../../src/middleware/rateLimiters.js');

describe('rate limiting (A-09)', () => {
  // Every test file gets fresh limiter counters, and all requests here come from the same IP.

  it('blocks the 6th wrong login with 429, in the standard error format', async () => {
    const user = await createUser();
    const wrongLogin = () =>
      request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-password' });

    for (let i = 1; i <= 5; i++) {
      expect((await wrongLogin()).status).toBe(401);
    }
    const sixth = await wrongLogin();
    expect(sixth.status).toBe(429);
    expect(sixth.body.error.message).toMatch(/too many/i);
    expect(sixth.body.error).not.toHaveProperty('details'); // details only for validation errors
  });

  it('also blocks a correct login once the limit is reached', async () => {
    const user = await createUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(429); // same IP as the previous test
  });

  it('limits registration to 5 requests per window', async () => {
    const register = (i) =>
      request(app)
        .post('/api/auth/register')
        .send({ firstName: 'A', lastName: 'B', email: `u${i}@test.com`, password: 'password123' });

    for (let i = 1; i <= 5; i++) {
      expect((await register(i)).status).toBe(201);
    }
    expect((await register(6)).status).toBe(429);
  });
});
