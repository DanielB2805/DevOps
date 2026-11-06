import fs from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Avatars are written to a temp folder, not into the real backend/uploads
const uploadDir = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  return mkdtempSync(join(tmpdir(), 'uploads-test-'));
});
vi.mock('../../src/config/uploads.js', () => ({ UPLOAD_DIR: uploadDir }));

import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { UNKNOWN_UUID, bearer, createRecipe, createUser } from './helpers.js';

afterAll(() => fs.rmSync(uploadDir, { recursive: true, force: true }));

describe('GET /api/users/:id (A-10)', () => {
  it('returns the public profile without email or password, no login needed', async () => {
    const user = await createUser({
      firstName: 'Anna',
      lastName: 'Cook',
      bio: 'Hello',
      email: 'secret@test.com',
    });
    const res = await request(app).get(`/api/users/${user.id}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: user.id,
      firstName: 'Anna',
      lastName: 'Cook',
      bio: 'Hello',
      avatarUrl: null,
      coverUrl: null,
      badges: [],
    });
    expect(res.body.user.createdAt).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toMatch(/email|secret@test|password/i);
  });

  it('counts recipes, followers, following and likes received correctly', async () => {
    const anna = await createUser();
    const ben = await createUser();
    const cara = await createUser();

    const pub1 = await createRecipe(anna);
    const pub2 = await createRecipe(anna);
    const draft = await createRecipe(anna, { publishedAt: null });
    const hidden = await createRecipe(anna, { visibility: 'private' });

    await prisma.follow.create({ data: { followerId: ben.id, followingId: anna.id } });
    await prisma.follow.create({ data: { followerId: anna.id, followingId: ben.id } });
    await prisma.follow.create({ data: { followerId: anna.id, followingId: cara.id } });
    for (const r of [pub1, pub2, draft, hidden]) {
      await prisma.like.create({ data: { userId: ben.id, recipeId: r.id } });
    }

    const res = await request(app).get(`/api/users/${anna.id}`);
    expect(res.body.user.counts).toEqual({
      recipes: 2, // draft and private are not counted
      followers: 1,
      following: 2,
      likesReceived: 2, // likes on draft/private recipes are not counted
    });
  });

  it('includes badges with their award date', async () => {
    const user = await createUser();
    const badge = await prisma.badge.create({
      data: { name: 'First recipe', icon: 'star', description: 'Posted one' },
    });
    await prisma.userBadge.create({ data: { userId: user.id, badgeId: badge.id } });

    const res = await request(app).get(`/api/users/${user.id}`);
    expect(res.body.user.badges).toEqual([
      {
        id: badge.id,
        name: 'First recipe',
        icon: 'star',
        description: 'Posted one',
        awardedAt: expect.any(String),
      },
    ]);
  });

  it('returns 400 for an invalid id and 404 for an unknown user', async () => {
    expect((await request(app).get('/api/users/not-a-uuid')).status).toBe(400);
    const res = await request(app).get(`/api/users/${UNKNOWN_UUID}`);
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('User not found');
  });
});

describe('PUT /api/users/me (A-11)', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).put('/api/users/me').send({ bio: 'x' });
    expect(res.status).toBe(401);
  });

  it('updates first name, last name and bio of the logged-in user', async () => {
    const user = await createUser();
    const res = await request(app)
      .put('/api/users/me')
      .set(bearer(user))
      .send({ firstName: '  Annie ', lastName: 'Baker', bio: 'I love pasta' });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      firstName: 'Annie',
      lastName: 'Baker',
      bio: 'I love pasta',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    const inDb = await prisma.user.findUnique({ where: { id: user.id } });
    expect(inDb.firstName).toBe('Annie');
  });

  it('allows changing a single field', async () => {
    const user = await createUser({ firstName: 'Keep', bio: 'old' });
    const res = await request(app).put('/api/users/me').set(bearer(user)).send({ bio: 'new' });
    expect(res.body.user).toMatchObject({ firstName: 'Keep', bio: 'new' });
  });

  it('only changes the own profile, and ignores email / id / passwordHash', async () => {
    const me = await createUser({ email: 'me@test.com' });
    const other = await createUser({ firstName: 'Other' });

    const res = await request(app)
      .put('/api/users/me')
      .set(bearer(me))
      .send({ bio: 'hi', id: other.id, email: 'evil@test.com', passwordHash: 'hacked' });

    expect(res.status).toBe(200);
    const meAfter = await prisma.user.findUnique({ where: { id: me.id } });
    expect(meAfter.email).toBe('me@test.com');
    expect(meAfter.passwordHash).toBe(me.passwordHash);
    expect(meAfter.bio).toBe('hi');
    const otherAfter = await prisma.user.findUnique({ where: { id: other.id } });
    expect(otherAfter).toMatchObject({ firstName: 'Other', bio: null });
  });

  it('clears the bio with an empty string', async () => {
    const user = await createUser({ bio: 'something' });
    const res = await request(app).put('/api/users/me').set(bearer(user)).send({ bio: '' });
    expect(res.body.user.bio).toBeNull();
  });

  it.each([
    ['an empty body', {}],
    ['a blank first name', { firstName: '   ' }],
    ['a bio longer than 500 characters', { bio: 'x'.repeat(501) }],
  ])('returns 400 for %s', async (_name, body) => {
    const user = await createUser();
    const res = await request(app).put('/api/users/me').set(bearer(user)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
  });
});

describe('POST /api/users/me/avatar (A-12)', () => {
  // smallest valid PNG (1x1 pixel)
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const upload = (
    user,
    file = png,
    options = { filename: 'me.png', contentType: 'image/png' },
    field = 'avatar',
  ) => request(app).post('/api/users/me/avatar').set(bearer(user)).attach(field, file, options);

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/users/me/avatar').attach('avatar', png, 'me.png');
    expect(res.status).toBe(401);
  });

  it('saves the image, stores its URL, and the avatar shows up on the profile', async () => {
    const user = await createUser();
    const res = await upload(user);

    expect(res.status).toBe(200);
    const { avatarUrl } = res.body.user;
    expect(avatarUrl).toMatch(/^\/uploads\/avatars\/[0-9a-f-]+\.png$/);
    expect(fs.existsSync(path.join(uploadDir, avatarUrl.replace('/uploads/', '')))).toBe(true);

    const profile = await request(app).get(`/api/users/${user.id}`);
    expect(profile.body.user.avatarUrl).toBe(avatarUrl);

    const file = await request(app).get(avatarUrl);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/png');
  });

  it('deletes the old file when a new avatar is uploaded', async () => {
    const user = await createUser();
    const first = (await upload(user)).body.user.avatarUrl;
    const second = (await upload(user)).body.user.avatarUrl;

    expect(second).not.toBe(first);
    expect(fs.existsSync(path.join(uploadDir, first.replace('/uploads/', '')))).toBe(false);
    expect(fs.existsSync(path.join(uploadDir, second.replace('/uploads/', '')))).toBe(true);
  });

  it('rejects files over 2 MB with 413', async () => {
    const user = await createUser();
    const big = Buffer.concat([png, Buffer.alloc(3 * 1024 * 1024)]);
    const res = await upload(user, big);
    expect(res.status).toBe(413);
    expect(res.body.error.message).toBe('File too large');
  });

  it('rejects non-images (by mimetype)', async () => {
    const user = await createUser();
    const pdf = await upload(user, Buffer.from('%PDF-1.4'), {
      filename: 'x.pdf',
      contentType: 'application/pdf',
    });
    const svg = await upload(user, Buffer.from('<svg/>'), {
      filename: 'x.svg',
      contentType: 'image/svg+xml',
    });
    expect(pdf.status).toBe(400);
    expect(svg.status).toBe(400);
  });

  it('rejects fake images: a text file that only claims to be a PNG', async () => {
    const user = await createUser();
    const res = await upload(user, Buffer.from('<script>alert(1)</script>'), {
      filename: 'evil.png',
      contentType: 'image/png',
    });
    expect(res.status).toBe(400);
    expect(
      fs.existsSync(path.join(uploadDir, 'avatars'))
        ? fs.readdirSync(path.join(uploadDir, 'avatars'))
        : [],
    ).not.toContain('evil.png');
    expect((await prisma.user.findUnique({ where: { id: user.id } })).avatarUrl).toBeNull();
  });

  it('returns 400 when no file or the wrong form field is sent', async () => {
    const user = await createUser();
    const noFile = await request(app).post('/api/users/me/avatar').set(bearer(user));
    const wrongField = await upload(
      user,
      png,
      { filename: 'a.png', contentType: 'image/png' },
      'file',
    );
    expect(noFile.status).toBe(400);
    expect(wrongField.status).toBe(400);
  });
});
