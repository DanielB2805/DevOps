import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import optionalAuth from '../../src/middleware/optionalAuth.js';
import { recipeCardSelect, toRecipeCard } from '../../src/services/recipeCard.js';
import { UNKNOWN_UUID, bearer, createRecipe, createUser, tokenFor } from './helpers.js';

const like = (user, recipeId) =>
  request(app).post(`/api/recipes/${recipeId}/like`).set(bearer(user));
const unlike = (user, recipeId) =>
  request(app).delete(`/api/recipes/${recipeId}/like`).set(bearer(user));
const likeRows = (recipeId) => prisma.like.count({ where: { recipeId } });

describe('POST /api/recipes/:id/like (A-13)', () => {
  it('likes a recipe and returns isLiked and the new count', async () => {
    const author = await createUser();
    const fan = await createUser();
    const recipe = await createRecipe(author);

    const res = await like(fan, recipe.id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ isLiked: true, likeCount: 1 });
    expect(
      await prisma.like.findUnique({
        where: { userId_recipeId: { userId: fan.id, recipeId: recipe.id } },
      }),
    ).not.toBeNull();
  });

  it('counts likes of different users', async () => {
    const author = await createUser();
    const recipe = await createRecipe(author);
    await like(await createUser(), recipe.id);
    const res = await like(await createUser(), recipe.id);
    expect(res.body.likeCount).toBe(2);
  });

  it('causes no error when sent twice, and keeps exactly one row in the likes table', async () => {
    const fan = await createUser();
    const recipe = await createRecipe(await createUser());

    expect((await like(fan, recipe.id)).status).toBe(200);
    const again = await like(fan, recipe.id);
    expect(again.status).toBe(200);
    expect(again.body).toEqual({ isLiked: true, likeCount: 1 });
    expect(await likeRows(recipe.id)).toBe(1);
  });

  it('survives several identical requests at the same time', async () => {
    const fan = await createUser();
    const recipe = await createRecipe(await createUser());
    const results = await Promise.all([1, 2, 3, 4].map(() => like(fan, recipe.id)));
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    expect(await likeRows(recipe.id)).toBe(1);
  });

  it('lets users like their own recipes', async () => {
    const author = await createUser();
    const recipe = await createRecipe(author, { publishedAt: null }); // even a draft
    expect((await like(author, recipe.id)).status).toBe(200);
  });

  it('returns 404 for a non-existent recipe', async () => {
    const res = await like(await createUser(), UNKNOWN_UUID);
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Recipe not found');
  });

  it("returns 404 for somebody else's private or unpublished recipe", async () => {
    const author = await createUser();
    const fan = await createUser();
    const priv = await createRecipe(author, { visibility: 'private' });
    const draft = await createRecipe(author, { publishedAt: null });
    expect((await like(fan, priv.id)).status).toBe(404);
    expect((await like(fan, draft.id)).status).toBe(404);
    expect(await prisma.like.count()).toBe(0);
  });

  it('returns 401 without a token and 400 for an invalid id', async () => {
    const recipe = await createRecipe(await createUser());
    expect((await request(app).post(`/api/recipes/${recipe.id}/like`)).status).toBe(401);
    expect((await like(await createUser(), 'not-a-uuid')).status).toBe(400);
  });
});

describe('DELETE /api/recipes/:id/like (A-13)', () => {
  it('removes the like and returns the new count', async () => {
    const fan = await createUser();
    const other = await createUser();
    const recipe = await createRecipe(await createUser());
    await like(fan, recipe.id);
    await like(other, recipe.id);

    const res = await unlike(fan, recipe.id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ isLiked: false, likeCount: 1 }); // the other user's like stays
    expect(await likeRows(recipe.id)).toBe(1);
  });

  it('causes no error when the recipe was not liked, or when sent twice', async () => {
    const fan = await createUser();
    const recipe = await createRecipe(await createUser());
    expect((await unlike(fan, recipe.id)).body).toEqual({ isLiked: false, likeCount: 0 });
    await like(fan, recipe.id);
    await unlike(fan, recipe.id);
    expect((await unlike(fan, recipe.id)).status).toBe(200);
  });

  it('still works after the recipe was made private by its author', async () => {
    const author = await createUser();
    const fan = await createUser();
    const recipe = await createRecipe(author);
    await like(fan, recipe.id);
    await prisma.recipe.update({ where: { id: recipe.id }, data: { visibility: 'private' } });

    const res = await unlike(fan, recipe.id);
    expect(res.status).toBe(200);
    expect(await likeRows(recipe.id)).toBe(0);
  });

  it('returns 404 for a non-existent recipe and 401 without a token', async () => {
    expect((await unlike(await createUser(), UNKNOWN_UUID)).status).toBe(404);
    const recipe = await createRecipe(await createUser());
    expect((await request(app).delete(`/api/recipes/${recipe.id}/like`)).status).toBe(401);
  });
});

describe('GET /api/users/me/liked (A-14)', () => {
  const likeAt = (user, recipe, secondsAgo) =>
    prisma.like.create({
      data: {
        userId: user.id,
        recipeId: recipe.id,
        createdAt: new Date(Date.now() - secondsAgo * 1000),
      },
    });

  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/users/me/liked')).status).toBe(401);
  });

  it('returns an empty page when nothing was liked', async () => {
    const res = await request(app)
      .get('/api/users/me/liked')
      .set(bearer(await createUser()));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [], page: 1, limit: 12, total: 0, totalPages: 0 });
  });

  it('returns recipe cards: author, flat categories, likeCount and isLiked', async () => {
    const author = await createUser({ firstName: 'Chef' });
    const fan = await createUser();
    const category = await prisma.category.create({
      data: { name: 'Italian', slug: 'italian', type: 'cuisine' },
    });
    const recipe = await createRecipe(author, {
      title: 'Pasta',
      prepMinutes: 10,
      categories: { create: [{ categoryId: category.id }] },
    });
    await likeAt(fan, recipe, 10);
    await likeAt(author, recipe, 5);

    const res = await request(app).get('/api/users/me/liked').set(bearer(fan));
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({
      id: recipe.id,
      title: 'Pasta',
      prepMinutes: 10,
      author: { id: author.id, firstName: 'Chef', avatarUrl: null },
      categories: [{ id: category.id, name: 'Italian', slug: 'italian', type: 'cuisine' }],
      likeCount: 2,
      isLiked: true,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/email|password/i);
  });

  it('lists the most recently liked recipe first', async () => {
    const author = await createUser();
    const fan = await createUser();
    const [a, b, c] = [
      await createRecipe(author, { title: 'A' }),
      await createRecipe(author, { title: 'B' }),
      await createRecipe(author, { title: 'C' }),
    ];
    await likeAt(fan, b, 300);
    await likeAt(fan, c, 100); // newest
    await likeAt(fan, a, 200);

    const res = await request(app).get('/api/users/me/liked').set(bearer(fan));
    expect(res.body.items.map((r) => r.title)).toEqual(['C', 'A', 'B']);
  });

  it('paginates with page and limit', async () => {
    const author = await createUser();
    const fan = await createUser();
    for (let i = 1; i <= 5; i++)
      await likeAt(fan, await createRecipe(author, { title: `R${i}` }), i * 10);

    const get = (query) => request(app).get(`/api/users/me/liked?${query}`).set(bearer(fan));
    const p1 = (await get('page=1&limit=2')).body;
    const p3 = (await get('page=3&limit=2')).body;

    expect(p1.items.map((r) => r.title)).toEqual(['R1', 'R2']);
    expect(p1).toMatchObject({ page: 1, limit: 2, total: 5, totalPages: 3 });
    expect(p3.items.map((r) => r.title)).toEqual(['R5']);
    expect((await get('page=4&limit=2')).body.items).toEqual([]);
  });

  it('rejects invalid pagination values with 400', async () => {
    const fan = await createUser();
    for (const query of ['limit=500', 'limit=0', 'page=0', 'page=abc']) {
      const res = await request(app).get(`/api/users/me/liked?${query}`).set(bearer(fan));
      expect(res.status, query).toBe(400);
    }
  });

  it('does not list recipes that were made private or unpublished, and only the own likes', async () => {
    const author = await createUser();
    const fan = await createUser();
    const stranger = await createUser();
    const visible = await createRecipe(author, { title: 'Visible' });
    const gone = await createRecipe(author, { title: 'Gone' });
    await likeAt(fan, visible, 20);
    await likeAt(fan, gone, 10);
    await likeAt(stranger, visible, 5);
    await prisma.recipe.update({ where: { id: gone.id }, data: { visibility: 'private' } });

    const res = await request(app).get('/api/users/me/liked').set(bearer(fan));
    expect(res.body.items.map((r) => r.title)).toEqual(['Visible']);
    expect(res.body.total).toBe(1);
  });

  it('shows liked recipes right after liking via the endpoint (A-13 + A-14 together)', async () => {
    const fan = await createUser();
    const recipe = await createRecipe(await createUser());
    await like(fan, recipe.id);
    expect((await request(app).get('/api/users/me/liked').set(bearer(fan))).body.total).toBe(1);
    await unlike(fan, recipe.id);
    expect((await request(app).get('/api/users/me/liked').set(bearer(fan))).body.total).toBe(0);
  });
});

describe('isLiked in recipe responses (A-15)', () => {
  // Daniel's endpoints use these two helpers, so we test them directly against the DB
  const card = async (recipeId, viewerId) =>
    toRecipeCard(
      await prisma.recipe.findUnique({
        where: { id: recipeId },
        select: recipeCardSelect(viewerId),
      }),
    );

  it('is true for the user who liked it, false for everybody else, false when logged out', async () => {
    const author = await createUser();
    const fan = await createUser();
    const other = await createUser();
    const recipe = await createRecipe(author);
    await like(fan, recipe.id);

    expect((await card(recipe.id, fan.id)).isLiked).toBe(true);
    expect((await card(recipe.id, other.id)).isLiked).toBe(false);
    expect((await card(recipe.id, undefined)).isLiked).toBe(false);
    expect((await card(recipe.id, fan.id)).likeCount).toBe(1);
  });

  it('flips when the like is removed', async () => {
    const fan = await createUser();
    const recipe = await createRecipe(await createUser());
    await like(fan, recipe.id);
    await unlike(fan, recipe.id);
    expect((await card(recipe.id, fan.id)).isLiked).toBe(false);
  });
});

describe('optionalAuth middleware (A-15)', () => {
  const run = async (headers) => {
    const req = { headers };
    const next = vi.fn();
    optionalAuth(req, {}, next);
    return { req, next };
  };

  it('lets anonymous visitors through without req.user', async () => {
    const { req, next } = await run({});
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toBeUndefined();
  });

  it('sets req.user for a valid token', async () => {
    const user = await createUser();
    const { req, next } = await run({ authorization: `Bearer ${tokenFor(user)}` });
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({ id: user.id });
  });

  it('answers 401 for an invalid or expired token instead of silently treating the user as logged out', async () => {
    const user = await createUser();
    const expired = jwt.sign({ sub: user.id }, process.env.JWT_ACCESS_SECRET, { expiresIn: -10 });
    for (const authorization of ['Bearer garbage', `Bearer ${expired}`]) {
      const { next } = await run({ authorization });
      expect(next.mock.calls[0][0].status).toBe(401);
    }
  });
});
