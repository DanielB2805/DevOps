import { describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { PASSWORD, bearer, createUser, tokenFor } from './helpers.js';

const login = (email, password = PASSWORD) =>
  request(app).post('/api/auth/login').send({ email, password });
// "refreshToken=abc; Max-Age=...; Path=/auth; HttpOnly" -> "refreshToken=abc"
const cookieOf = (res) => res.headers['set-cookie'][0].split(';')[0];

describe('POST /api/auth/register (A-04)', () => {
  const valid = {
    firstName: 'Anna',
    lastName: 'Test',
    email: 'anna@test.com',
    password: 'password123',
  };

  it('creates the user and returns it without any password data', async () => {
    const res = await request(app).post('/api/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      firstName: 'Anna',
      lastName: 'Test',
      email: 'anna@test.com',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('stores the password hashed, never as plain text', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const user = await prisma.user.findUnique({ where: { email: 'anna@test.com' } });
    expect(user.passwordHash).not.toBe(valid.password);
    expect(await bcrypt.compare(valid.password, user.passwordHash)).toBe(true);
  });

  it('lowercases the email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, email: 'Anna@TEST.com' });
    expect(res.body.user.email).toBe('anna@test.com');
  });

  it('returns 409 for a duplicate email (also with different capitalization)', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, email: 'ANNA@test.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Email already in use');
    expect(await prisma.user.count()).toBe(1);
  });

  it.each([
    ['password shorter than 8 characters', { password: '1234567' }, 'body.password'],
    ['invalid email', { email: 'not-an-email' }, 'body.email'],
    ['missing first name', { firstName: '' }, 'body.firstName'],
    ['missing last name', { lastName: undefined }, 'body.lastName'],
  ])('returns 400 for %s', async (_name, change, path) => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.path)).toContain(path);
    expect(await prisma.user.count()).toBe(0);
  });
});

describe('POST /api/auth/login (A-05)', () => {
  it('returns a 15 minute access token and the user without password', async () => {
    const user = await createUser();
    const res = await login(user.email);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);

    const payload = jwt.verify(res.body.accessToken, process.env.JWT_ACCESS_SECRET);
    expect(payload.sub).toBe(user.id);
    expect(payload.exp - payload.iat).toBe(15 * 60);
  });

  it('sets the refresh token as a 7 day httpOnly cookie', async () => {
    const user = await createUser();
    const res = await login(user.email);
    const cookie = res.headers['set-cookie'][0];

    expect(cookie).toMatch(/^refreshToken=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Max-Age=604800/); // 7 days
    expect(cookie).toMatch(/Path=\/api\/auth/);
    expect(JSON.stringify(res.body)).not.toContain(cookieOf(res).split('=')[1]); // not in the body
  });

  it('stores only a hash of the refresh token in the DB, valid for 7 days', async () => {
    const user = await createUser();
    const res = await login(user.email);
    const token = cookieOf(res).split('=')[1];

    const rows = await prisma.refreshToken.findMany({ where: { userId: user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).not.toBe(token);
    expect(rows[0].tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0].revokedAt).toBeNull();
    const days = (rows[0].expiresAt - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThanOrEqual(7);
  });

  it('returns the same 401 message for a wrong email and a wrong password', async () => {
    const user = await createUser();
    const wrongPassword = await login(user.email, 'wrong-password');
    const wrongEmail = await login('nobody@test.com');

    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(wrongEmail.body);
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
  });

  it('accepts the email in any capitalization', async () => {
    const user = await createUser();
    const res = await login(user.email.toUpperCase());
    expect(res.status).toBe(200);
  });

  it('returns 400 when email or password is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@test.com' });
    expect(res.status).toBe(400);
  });
});

describe('requireAuth + GET /api/auth/me (A-06, A-07)', () => {
  it('returns the logged-in user without the password', async () => {
    const user = await createUser();
    const res = await request(app).get('/api/auth/me').set(bearer(user));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, email: user.email });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBeTruthy();
  });

  it('returns 401 for a wrong auth scheme', async () => {
    const user = await createUser();
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Basic ${tokenFor(user)}`);
    expect(res.status).toBe(401);
  });

  it('returns 401 for a garbage token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  it('returns 401 for a token signed with another secret', async () => {
    const user = await createUser();
    const forged = jwt.sign({ sub: user.id }, 'some-other-secret');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('returns 401 for an expired token', async () => {
    const user = await createUser();
    const expired = tokenFor(user, { expiresIn: -10 });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/expired|invalid/i);
  });

  it('returns 401 when the account no longer exists', async () => {
    const user = await createUser();
    const token = tokenFor(user);
    await prisma.user.delete({ where: { id: user.id } });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/refresh and /api/auth/logout (A-08)', () => {
  const loginCookie = async () => {
    const user = await createUser();
    const res = await login(user.email);
    return { user, cookie: cookieOf(res) };
  };

  it('returns a new working access token for a valid refresh cookie', async () => {
    const { user, cookie } = await loginCookie();
    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie);

    expect(res.status).toBe(200);
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${res.body.accessToken}`);
    expect(me.body.user.id).toBe(user.id);
  });

  it('returns 401 without a cookie or with a made-up token', async () => {
    expect((await request(app).post('/api/auth/refresh')).status).toBe(401);
    const fake = await request(app).post('/api/auth/refresh').set('Cookie', 'refreshToken=made-up');
    expect(fake.status).toBe(401);
  });

  it('returns 401 for an expired refresh token', async () => {
    const { cookie } = await loginCookie();
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });

  it('logout clears the cookie, revokes the token, and refreshing fails afterwards', async () => {
    const { cookie } = await loginCookie();

    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(out.status).toBe(204);
    expect(out.headers['set-cookie'][0]).toMatch(/^refreshToken=;/); // cleared

    const row = await prisma.refreshToken.findFirst();
    expect(row.revokedAt).not.toBeNull();

    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });

  it('logout only ends the current session, not the other devices', async () => {
    const user = await createUser();
    const phone = cookieOf(await login(user.email));
    const laptop = cookieOf(await login(user.email));

    await request(app).post('/api/auth/logout').set('Cookie', phone);

    expect((await request(app).post('/api/auth/refresh').set('Cookie', phone)).status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', laptop)).status).toBe(200);
  });

  it('logout without a cookie still succeeds', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(204);
  });
});
