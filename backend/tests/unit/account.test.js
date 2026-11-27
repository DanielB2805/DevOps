import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { PASSWORD, bearer, createUser } from './helpers.js';

// Register with login, CurrentUser, diet preferences and password reset (docs/API.md, Auth)

const diet = (name) =>
  prisma.category.create({ data: { name, slug: name.toLowerCase(), type: 'diet' } });

const valid = {
  firstName: 'Anna',
  lastName: 'Test',
  email: 'anna@test.com',
  password: 'password123',
};

describe('POST /api/auth/register logs in directly', () => {
  it('returns an access token, the CurrentUser and sets the refresh cookie', async () => {
    const veggie = await diet('Vegetarian');
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, dietPreferenceIds: [veggie.id] });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.headers['set-cookie'][0]).toMatch(/^refreshToken=.+SameSite=Strict/i);
    expect(res.body.user).toMatchObject({
      email: 'anna@test.com',
      dietPreferences: [{ id: veggie.id, name: 'Vegetarian', slug: 'vegetarian', type: 'diet' }],
    });

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${res.body.accessToken}`);
    expect(me.body.id).toBe(res.body.user.id);
  });

  it('returns 400 for a category that is not a diet', async () => {
    const meal = await prisma.category.create({
      data: { name: 'Dinner', slug: 'dinner', type: 'meal' },
    });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, dietPreferenceIds: [meal.id] });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('dietPreferenceIds');
    expect(await prisma.user.count()).toBe(0);
  });
});

describe('PUT /api/users/me/diet-preferences', () => {
  it('replaces the diet preferences completely', async () => {
    const [a, b] = [await diet('Vegan'), await diet('Keto')];
    const user = await createUser();
    await prisma.userDietPreference.create({ data: { userId: user.id, categoryId: a.id } });

    const res = await request(app)
      .put('/api/users/me/diet-preferences')
      .set(bearer(user))
      .send({ categoryIds: [b.id] });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      dietPreferences: [{ id: b.id, name: 'Keto', slug: 'keto', type: 'diet' }],
    });
  });

  it('returns 400 for a non-diet category and 401 without a token', async () => {
    const meal = await prisma.category.create({
      data: { name: 'Lunch', slug: 'lunch', type: 'meal' },
    });
    const user = await createUser();
    const res = await request(app)
      .put('/api/users/me/diet-preferences')
      .set(bearer(user))
      .send({ categoryIds: [meal.id] });
    expect(res.status).toBe(400);
    const noToken = await request(app)
      .put('/api/users/me/diet-preferences')
      .send({ categoryIds: [] });
    expect(noToken.status).toBe(401);
  });
});

describe('POST /api/auth/forgot-password + /api/auth/reset-password', () => {
  const MESSAGE = { message: 'If this email is registered, a reset link has been sent.' };

  // The reset token is only sent by mail, so the test puts a known token into the DB
  const createReset = (user, overrides = {}) =>
    prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: createHash('sha256').update('known-token').digest('hex'),
        expiresAt: new Date(Date.now() + 60_000),
        ...overrides,
      },
    });
  const reset = (password = 'brand-new-pass') =>
    request(app).post('/api/auth/reset-password').send({ token: 'known-token', password });

  it('answers 202 with the same message for known and unknown emails', async () => {
    const user = await createUser();
    const known = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
    const unknown = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@test.com' });

    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(known.body).toEqual(MESSAGE);
    expect(unknown.body).toEqual(MESSAGE);

    const rows = await prisma.passwordReset.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).toMatch(/^[0-9a-f]{64}$/);
    const minutes = (rows[0].expiresAt - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(59);
    expect(minutes).toBeLessThanOrEqual(60);
  });

  it('sets the new password, works only once and logs out all devices', async () => {
    const user = await createUser();
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: PASSWORD });
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    await createReset(user);

    expect((await reset()).status).toBe(204);
    expect((await reset()).status).toBe(400); // used_at is set

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'brand-new-pass' });
    expect(newLogin.status).toBe(200);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', cookie)).status).toBe(401);
  });

  it('returns 400 for an expired token, an unknown token or a short password', async () => {
    const user = await createUser();
    await createReset(user, { expiresAt: new Date(Date.now() - 1000) });
    expect((await reset()).status).toBe(400);
    const unknown = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'made-up', password: 'brand-new-pass' });
    expect(unknown.status).toBe(400);
    expect((await reset('short')).status).toBe(400);
  });
});
