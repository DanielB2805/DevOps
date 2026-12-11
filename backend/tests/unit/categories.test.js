import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';

beforeEach(async () => {
  // created out of order on purpose
  await prisma.category.createMany({
    data: [
      { name: 'Vegetarian', slug: 'vegetarian', type: 'diet' },
      { name: 'Noodles', slug: 'noodles', type: 'dish' },
      { name: 'Lunch', slug: 'lunch', type: 'meal' },
      { name: 'Dinner', slug: 'dinner', type: 'meal' },
      { name: 'Gluten-free', slug: 'gluten-free', type: 'diet' },
    ],
  });
});

describe('GET /api/categories (C-06)', () => {
  it('lists every category without a login, sorted by type and then name', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body.items.map((c) => `${c.type}:${c.slug}`)).toEqual([
      'diet:gluten-free',
      'diet:vegetarian',
      'dish:noodles',
      'meal:dinner',
      'meal:lunch',
    ]);
  });

  it('returns the Category format from docs/API.md', async () => {
    const res = await request(app).get('/api/categories');
    for (const category of res.body.items) {
      expect(Object.keys(category).sort()).toEqual(['id', 'name', 'slug', 'type']);
      expect(category.id).toEqual(expect.any(Number));
    }
    expect(res.body.items.find((c) => c.slug === 'dinner')).toMatchObject({
      name: 'Dinner',
      type: 'meal',
    });
  });

  it.each([
    ['meal', ['dinner', 'lunch']],
    ['diet', ['gluten-free', 'vegetarian']],
    ['dish', ['noodles']],
  ])('filters by ?type=%s', async (type, slugs) => {
    const res = await request(app).get(`/api/categories?type=${type}`);
    expect(res.status).toBe(200);
    expect(res.body.items.map((c) => c.slug)).toEqual(slugs);
  });

  it.each(['snack', 'MEAL', ''])('returns 400 for ?type=%s', async (type) => {
    const res = await request(app).get(`/api/categories?type=${type}`);
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('type');
  });

  it('returns an empty list when there are no categories', async () => {
    await prisma.category.deleteMany();
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [] });
  });
});
