import fs from 'node:fs';
import { afterAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Images are written to a temp folder, not into the real backend/uploads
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

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

describe('GET /api/users/:id with a token', () => {
  it('includes isFollowing only when a token is sent', async () => {
    const anna = await createUser();
    const ben = await createUser();
    await prisma.follow.create({ data: { followerId: ben.id, followingId: anna.id } });

    const guest = await request(app).get(`/api/users/${anna.id}`);
    expect(guest.body).not.toHaveProperty('isFollowing');
    const asBen = await request(app).get(`/api/users/${anna.id}`).set(bearer(ben));
    expect(asBen.body.isFollowing).toBe(true);
  });
});

describe('Cover image upload and delete', () => {
  it('uploads a cover, returns { coverUrl } and deletes it again', async () => {
    const user = await createUser();
    const res = await request(app)
      .post('/api/users/me/cover')
      .set(bearer(user))
      .attach('image', png, { filename: 'c.png', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ coverUrl: expect.stringMatching(/^\/uploads\/covers\/.+\.png$/) });

    const del = await request(app).delete('/api/users/me/cover').set(bearer(user));
    expect(del.status).toBe(204);
    expect((await prisma.user.findUnique({ where: { id: user.id } })).coverUrl).toBeNull();
  });

  it('DELETE /users/me/avatar removes the avatar', async () => {
    const user = await createUser({ avatarUrl: '/uploads/avatars/old.png' });
    const res = await request(app).delete('/api/users/me/avatar').set(bearer(user));
    expect(res.status).toBe(204);
    expect((await prisma.user.findUnique({ where: { id: user.id } })).avatarUrl).toBeNull();
  });
});

describe('GET /api/users/:id/recipes', () => {
  it('shows only published public recipes to others, plus private ones to the author', async () => {
    const author = await createUser();
    const pub = await createRecipe(author);
    const priv = await createRecipe(author, { visibility: 'private' });
    await createRecipe(author, { publishedAt: null });

    const guest = await request(app).get(`/api/users/${author.id}/recipes`);
    expect(guest.status).toBe(200);
    expect(guest.body).toMatchObject({ total: 1, page: 1, limit: 12 });
    expect(guest.body.items.map((r) => r.id)).toEqual([pub.id]);

    const own = await request(app).get(`/api/users/${author.id}/recipes`).set(bearer(author));
    expect(own.body.items.map((r) => r.id).sort()).toEqual([pub.id, priv.id].sort());
  });

  it('returns drafts only for the own id, otherwise 403', async () => {
    const author = await createUser();
    const draft = await createRecipe(author, { publishedAt: null });

    const own = await request(app)
      .get(`/api/users/${author.id}/recipes?status=draft`)
      .set(bearer(author));
    expect(own.body.items.map((r) => r.id)).toEqual([draft.id]);

    const other = await request(app)
      .get(`/api/users/${author.id}/recipes?status=draft`)
      .set(bearer(await createUser()));
    expect(other.status).toBe(403);
  });

  it('returns 404 for an unknown user', async () => {
    expect((await request(app).get(`/api/users/${UNKNOWN_UUID}/recipes`)).status).toBe(404);
  });
});

describe('Follows', () => {
  it('follows (twice is fine), lists followers/following and unfollows', async () => {
    const anna = await createUser();
    const ben = await createUser();

    expect((await request(app).post(`/api/users/${anna.id}/follow`).set(bearer(ben))).status).toBe(
      204,
    );
    expect((await request(app).post(`/api/users/${anna.id}/follow`).set(bearer(ben))).status).toBe(
      204,
    );
    expect(await prisma.follow.count()).toBe(1);

    const followers = await request(app).get(`/api/users/${anna.id}/followers`);
    expect(followers.body).toMatchObject({ total: 1, page: 1, limit: 12 });
    expect(followers.body.items).toEqual([
      { id: ben.id, firstName: ben.firstName, lastName: ben.lastName, avatarUrl: null },
    ]);

    const following = await request(app).get(`/api/users/${ben.id}/following`).set(bearer(ben));
    expect(following.body.items).toEqual([
      expect.objectContaining({ id: anna.id, isFollowing: true }),
    ]);

    expect(
      (await request(app).delete(`/api/users/${anna.id}/follow`).set(bearer(ben))).status,
    ).toBe(204);
    expect(
      (await request(app).delete(`/api/users/${anna.id}/follow`).set(bearer(ben))).status,
    ).toBe(204);
    expect(await prisma.follow.count()).toBe(0);
  });

  it('returns 400 for following yourself, 404 for unknown users, 401 without token', async () => {
    const me = await createUser();
    expect((await request(app).post(`/api/users/${me.id}/follow`).set(bearer(me))).status).toBe(
      400,
    );
    expect(
      (await request(app).post(`/api/users/${UNKNOWN_UUID}/follow`).set(bearer(me))).status,
    ).toBe(404);
    expect((await request(app).delete(`/api/users/not-a-uuid/follow`).set(bearer(me))).status).toBe(
      404,
    );
    expect((await request(app).post(`/api/users/${me.id}/follow`)).status).toBe(401);
  });
});

describe('GET /api/users/:id/collections', () => {
  it('shows only public collections to others, all to the owner', async () => {
    const owner = await createUser();
    const recipe = await createRecipe(owner, { coverUrl: '/uploads/recipes/a.png' });
    const pub = await prisma.collection.create({
      data: {
        ownerId: owner.id,
        name: 'Public',
        isPublic: true,
        recipes: { create: [{ recipeId: recipe.id }] },
      },
    });
    await prisma.collection.create({ data: { ownerId: owner.id, name: 'Secret' } });

    const guest = await request(app).get(`/api/users/${owner.id}/collections`);
    expect(guest.body.total).toBe(1);
    expect(guest.body.items[0]).toMatchObject({
      id: pub.id,
      name: 'Public',
      isPublic: true,
      owner: { id: owner.id },
      recipeCount: 1,
      previewCovers: ['/uploads/recipes/a.png'],
    });

    const own = await request(app).get(`/api/users/${owner.id}/collections`).set(bearer(owner));
    expect(own.body.total).toBe(2);
  });
});

describe('GET /api/users/me/activity', () => {
  it('merges likes, comments and follows, newest first, without own actions', async () => {
    const me = await createUser();
    const fan = await createUser();
    const recipe = await createRecipe(me, { title: 'Udon' });
    const at = (min) => new Date(Date.now() - min * 60_000);

    await prisma.follow.create({
      data: { followerId: fan.id, followingId: me.id, createdAt: at(30) },
    });
    await prisma.like.create({ data: { userId: fan.id, recipeId: recipe.id, createdAt: at(20) } });
    await prisma.like.create({ data: { userId: me.id, recipeId: recipe.id, createdAt: at(15) } }); // own
    const comment = await prisma.comment.create({
      data: { recipeId: recipe.id, authorId: fan.id, body: 'Yum', createdAt: at(10) },
    });

    const res = await request(app).get('/api/users/me/activity').set(bearer(me));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 3, page: 1, limit: 12 });
    expect(res.body.items.map((i) => i.type)).toEqual(['comment', 'like', 'follow']);
    expect(res.body.items[0]).toMatchObject({
      user: { id: fan.id },
      recipe: { id: recipe.id, title: 'Udon' },
      comment: { id: comment.id, body: 'Yum' },
    });

    const page2 = await request(app).get('/api/users/me/activity?limit=2&page=2').set(bearer(me));
    expect(page2.body.items.map((i) => i.type)).toEqual(['follow']);
  });
});
