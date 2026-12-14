import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { PASSWORD, bearer, createUser } from './helpers.js';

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

// Per user, not per IP: all requests here come from the same IP, so a second user still
// getting through shows that the limit belongs to the account.
describe('per-user limits (security check)', () => {
  it('allows 30 image uploads per hour, counted across all upload routes', async () => {
    const [user, other] = [await createUser(), await createUser()];
    // No file attached: the limiter runs before multer, so these still count (and stay fast)
    const upload = (path, who = user) => request(app).post(path).set(bearer(who));

    for (let i = 1; i <= 30; i++) {
      expect((await upload('/api/uploads/recipe-image')).status).toBe(400);
    }
    const blocked = await upload('/api/uploads/recipe-image');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.message).toMatch(/too many uploads/i);
    expect((await upload('/api/users/me/avatar')).status).toBe(429);
    expect((await upload('/api/users/me/cover')).status).toBe(429);

    expect((await upload('/api/uploads/recipe-image', other)).status).toBe(400);
  });

  it('allows 30 new recipes per hour', async () => {
    const [user, other] = [await createUser(), await createUser()];
    // An empty body fails validation after the limiter: counted, but nothing is saved
    const create = (who = user) => request(app).post('/api/recipes').set(bearer(who)).send({});

    for (let i = 1; i <= 30; i++) {
      expect((await create()).status).toBe(400);
    }
    const blocked = await create();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.message).toMatch(/too many new recipes/i);

    expect((await create(other)).status).toBe(400);
  });
});
