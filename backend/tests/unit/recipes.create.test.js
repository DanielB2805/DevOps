import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { UNKNOWN_UUID, bearer, createUser } from './helpers.js';

// Everything that publishing needs (docs/API.md, POST /recipes), except the meal category:
// that one only exists per test, see `complete` below
const recipeFields = {
  title: 'Spicy Garlic Udon',
  description: 'Chewy noodles in a quick chili-garlic sauce.',
  coverUrl: '/uploads/recipes/udon.webp',
  prepMinutes: 10,
  cookMinutes: 15,
  servings: 2,
  difficulty: 'easy',
  cookNote: 'Add the chili oil at the very end.',
  ingredientSections: [
    { title: null, ingredients: [{ quantity: 400, unit: 'g', name: 'udon' }] },
    {
      title: 'For the sauce',
      ingredients: [
        { quantity: 2.5, unit: 'tbsp', name: 'soy sauce' },
        { quantity: 3, name: 'garlic cloves', note: 'finely sliced' },
        { name: 'spring onions' },
      ],
    },
  ],
  steps: [
    { title: 'Cook the noodles', description: 'Boil the udon for 3 minutes.' },
    { description: 'Fry the garlic.' },
  ],
};

let author;
let other;
let lunch; // a meal: publishing needs one
let complete;

const post = (body, user = author) =>
  request(app).post('/api/recipes').set(bearer(user)).send(body);
const fields = (res) => res.body.error.details.map((d) => d.field).sort();
const recipeCount = () => prisma.recipe.count();

beforeEach(async () => {
  author = await createUser();
  other = await createUser();
  lunch = await prisma.category.create({ data: { name: 'Lunch', slug: 'lunch', type: 'meal' } });
  complete = { ...recipeFields, categoryIds: [lunch.id] };
});

describe('POST /api/recipes (C-10): access', () => {
  it('returns 401 without a login and saves nothing', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .send({ ...complete, publish: true });
    expect(res.status).toBe(401);
    expect(await recipeCount()).toBe(0);
  });

  it('always saves the logged-in user as author, whatever the body says', async () => {
    const res = await post({ title: 'Mine', authorId: other.id, author: { id: other.id } });
    expect(res.status).toBe(201);
    expect(res.body.author.id).toBe(author.id);
    const saved = await prisma.recipe.findUnique({ where: { id: res.body.id } });
    expect(saved.authorId).toBe(author.id);
  });

  it('ignores id, publishedAt and stats from the body', async () => {
    const res = await post({
      title: 'Draft',
      id: UNKNOWN_UUID,
      publishedAt: '2020-01-01T00:00:00Z',
      stats: { likes: 99, comments: 99 },
    });
    expect(res.status).toBe(201);
    expect(res.body.id).not.toBe(UNKNOWN_UUID);
    expect(res.body.publishedAt).toBeNull();
    expect(res.body.stats).toEqual({ likes: 0, comments: 0 });
  });
});

describe('POST /api/recipes (C-10): drafts', () => {
  it('needs only a title and fills in the defaults', async () => {
    const res = await post({ title: '  Soup  ' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Soup', // trimmed
      description: null,
      coverUrl: null,
      prepMinutes: null,
      cookMinutes: null,
      totalMinutes: null,
      servings: null,
      difficulty: null,
      cookNote: null,
      visibility: 'public',
      allowComments: true,
      publishedAt: null,
      categories: [],
      ingredientSections: [],
      steps: [],
      stats: { likes: 0, comments: 0 },
      isLiked: false,
    });
  });

  it('saves empty optional texts as null', async () => {
    const res = await post({ title: 'Soup', description: '', cookNote: '   ', coverUrl: '' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ description: null, cookNote: null, coverUrl: null });
  });

  it('keeps a draft out of the public list and away from other users', async () => {
    const { body } = await post({ ...complete, publish: false });
    expect(body.publishedAt).toBeNull();
    expect((await request(app).get('/api/recipes')).body.total).toBe(0);
    expect((await request(app).get(`/api/recipes/${body.id}`).set(bearer(other))).status).toBe(404);
    expect((await request(app).get(`/api/recipes/${body.id}`).set(bearer(author))).status).toBe(
      200,
    );
  });
});

describe('POST /api/recipes (C-10): publishing', () => {
  it('publishes a complete recipe right away', async () => {
    const before = Date.now();
    const res = await post({ ...complete, publish: true });
    expect(res.status).toBe(201);
    const publishedAt = new Date(res.body.publishedAt).getTime();
    expect(publishedAt).toBeGreaterThanOrEqual(before - 1000);
    expect(publishedAt).toBeLessThanOrEqual(Date.now() + 1000);

    const list = await request(app).get('/api/recipes');
    expect(list.body.items.map((r) => r.id)).toEqual([res.body.id]);
  });

  it('lists every missing field when publishing an incomplete recipe, and saves nothing', async () => {
    const res = await post({ title: 'Half done', publish: true });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual([
      'cookMinutes',
      'coverUrl',
      'difficulty',
      'ingredientSections',
      'prepMinutes',
      'servings',
      'steps',
    ]);
    expect(res.body.error.details.find((d) => d.field === 'coverUrl').message).toBe(
      'A cover image is required to publish',
    );
    expect(await recipeCount()).toBe(0);
  });

  it('does not count sections without ingredients as ingredients', async () => {
    const res = await post({
      ...complete,
      ingredientSections: [{ title: 'Sauce', ingredients: [] }],
      publish: true,
    });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['ingredientSections']);
  });

  it('accepts 0 minutes as a time when publishing', async () => {
    const res = await post({ ...complete, prepMinutes: 0, cookMinutes: 0, publish: true });
    expect(res.status).toBe(201);
    expect(res.body.totalMinutes).toBe(0);
  });

  it('publishes a private recipe that only the author can see', async () => {
    const { body } = await post({ ...complete, visibility: 'private', publish: true });
    expect(body.publishedAt).not.toBeNull();
    expect((await request(app).get('/api/recipes')).body.total).toBe(0);
    expect((await request(app).get(`/api/recipes/${body.id}`)).status).toBe(404);
    expect((await request(app).get(`/api/recipes/${body.id}`).set(bearer(author))).status).toBe(
      200,
    );
  });
});

describe('POST /api/recipes: a meal is required to publish', () => {
  const MEAL_MISSING = [{ field: 'categoryIds', message: 'Choose a meal to publish' }];

  it('returns 400 when publishing without any category, and saves nothing', async () => {
    const res = await post({ ...complete, categoryIds: [], publish: true });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual(MEAL_MISSING);
    expect(await recipeCount()).toBe(0);
  });

  it('does not count diets and dishes as a meal', async () => {
    const vegan = await prisma.category.create({
      data: { name: 'Vegan', slug: 'vegan', type: 'diet' },
    });
    const soup = await prisma.category.create({
      data: { name: 'Soup', slug: 'soup', type: 'dish' },
    });
    const res = await post({ ...complete, categoryIds: [vegan.id, soup.id], publish: true });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual(MEAL_MISSING);
    expect(await recipeCount()).toBe(0);
  });

  it('publishes with a meal, with or without diets and dishes', async () => {
    const vegan = await prisma.category.create({
      data: { name: 'Vegan', slug: 'vegan', type: 'diet' },
    });
    const res = await post({ ...complete, categoryIds: [vegan.id, lunch.id], publish: true });
    expect(res.status).toBe(201);
    expect(res.body.categories.map((c) => c.slug).sort()).toEqual(['lunch', 'vegan']);
  });

  it('saves a draft without a meal', async () => {
    const res = await post({ ...complete, categoryIds: [], publish: false });
    expect(res.status).toBe(201);
    expect(res.body.publishedAt).toBeNull();
  });
});

describe('POST /api/recipes (C-10): content', () => {
  it('saves sections, ingredients and steps in the order they were sent', async () => {
    const res = await post({ ...complete, publish: true });
    expect(res.status).toBe(201);
    const { ingredientSections, steps } = res.body;

    // the section without a title holds ingredients without a section and comes first
    expect(ingredientSections.map((s) => s.title)).toEqual([null, 'For the sauce']);
    expect(ingredientSections[0].id).toBeNull();
    expect(ingredientSections[0].ingredients).toEqual([
      expect.objectContaining({ position: 0, quantity: 400, unit: 'g', name: 'udon', note: null }),
    ]);
    // quantities are JSON numbers (not Decimal strings), positions count per section
    expect(
      ingredientSections[1].ingredients.map(({ position, quantity, unit, name, note }) => ({
        position,
        quantity,
        unit,
        name,
        note,
      })),
    ).toEqual([
      { position: 0, quantity: 2.5, unit: 'tbsp', name: 'soy sauce', note: null },
      { position: 1, quantity: 3, unit: null, name: 'garlic cloves', note: 'finely sliced' },
      { position: 2, quantity: null, unit: null, name: 'spring onions', note: null },
    ]);
    // steps start at 1
    expect(
      steps.map(({ position, title, description }) => ({ position, title, description })),
    ).toEqual([
      { position: 1, title: 'Cook the noodles', description: 'Boil the udon for 3 minutes.' },
      { position: 2, title: null, description: 'Fry the garlic.' },
    ]);
    expect(res.body.totalMinutes).toBe(25);

    // the response is what was saved: a fresh GET returns the same recipe
    const fresh = await request(app).get(`/api/recipes/${res.body.id}`).set(bearer(author));
    expect(fresh.body).toEqual(res.body);
  });

  it('saves categories once, even when an id is sent twice', async () => {
    const dinner = await prisma.category.create({
      data: { name: 'Dinner', slug: 'dinner', type: 'meal' },
    });
    const vegan = await prisma.category.create({
      data: { name: 'Vegan', slug: 'vegan', type: 'diet' },
    });
    const res = await post({ title: 'Bowl', categoryIds: [vegan.id, dinner.id, vegan.id] });
    expect(res.status).toBe(201);
    expect(res.body.categories.map((c) => c.slug).sort()).toEqual(['dinner', 'vegan']);
    expect(res.body.categories[0]).toEqual({
      id: expect.any(Number),
      name: expect.any(String),
      slug: expect.any(String),
      type: expect.any(String),
    });
    expect(await prisma.recipeCategory.count()).toBe(2);
  });

  it('returns 400 for unknown category ids and saves nothing', async () => {
    const dinner = await prisma.category.create({
      data: { name: 'Dinner', slug: 'dinner', type: 'meal' },
    });
    const res = await post({ ...complete, categoryIds: [dinner.id, 9999], publish: true });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'categoryIds', message: 'Unknown category' }]);
    expect(await recipeCount()).toBe(0);
    expect(await prisma.ingredient.count()).toBe(0);
  });
});

describe('POST /api/recipes (C-10): invalid values', () => {
  // [what, body, field that must be reported]
  it.each([
    ['no title', { title: undefined }, 'title'],
    ['a blank title', { title: '   ' }, 'title'],
    ['a title over 150 characters', { title: 'x'.repeat(151) }, 'title'],
    ['a title that is not text', { title: 42 }, 'title'],
    ['an unknown difficulty', { difficulty: 'extreme' }, 'difficulty'],
    ['negative minutes', { prepMinutes: -1 }, 'prepMinutes'],
    ['minutes with decimals', { cookMinutes: 1.5 }, 'cookMinutes'],
    ['minutes as text', { prepMinutes: '10' }, 'prepMinutes'],
    ['0 servings', { servings: 0 }, 'servings'],
    ['an unknown visibility', { visibility: 'friends' }, 'visibility'],
    ['a cover that is not an uploaded image URL', { coverUrl: 'javascript:alert(1)' }, 'coverUrl'],
    ['publish as text', { publish: 'yes' }, 'publish'],
    ['category ids as text', { categoryIds: ['dinner'] }, 'categoryIds.0'],
    [
      'an ingredient without a name',
      { ingredientSections: [{ ingredients: [{ quantity: 1 }] }] },
      'ingredientSections.0.ingredients.0.name',
    ],
    [
      'a quantity of 0',
      { ingredientSections: [{ ingredients: [{ name: 'salt', quantity: 0 }] }] },
      'ingredientSections.0.ingredients.0.quantity',
    ],
    [
      'a unit over 20 characters',
      { ingredientSections: [{ ingredients: [{ name: 'salt', unit: 'u'.repeat(21) }] }] },
      'ingredientSections.0.ingredients.0.unit',
    ],
    [
      'a name over 200 characters',
      { ingredientSections: [{ ingredients: [{ name: 'n'.repeat(201) }] }] },
      'ingredientSections.0.ingredients.0.name',
    ],
    ['a step without a description', { steps: [{ title: 'Boil' }] }, 'steps.0.description'],
    [
      'a step title over 150 characters',
      { steps: [{ title: 't'.repeat(151), description: 'Boil.' }] },
      'steps.0.title',
    ],
    // Size limits (security check): one request must not create thousands of rows
    [
      'a step description over 2000 characters',
      { steps: [{ description: 'd'.repeat(2001) }] },
      'steps.0.description',
    ],
    ['more than 100 steps', { steps: Array(101).fill({ description: 'Stir.' }) }, 'steps'],
    [
      'more than 20 sections',
      { ingredientSections: Array(21).fill({ title: 'Part', ingredients: [] }) },
      'ingredientSections',
    ],
    [
      'more than 100 ingredients in a section',
      { ingredientSections: [{ ingredients: Array(101).fill({ name: 'salt' }) }] },
      'ingredientSections.0.ingredients',
    ],
    [
      'more than 20 categories',
      { categoryIds: Array.from({ length: 21 }, (_, i) => i + 1) },
      'categoryIds',
    ],
    // coverUrl: only images uploaded through our API, never someone else's server
    ['a cover from another site', { coverUrl: 'https://evil.example/pixel.png' }, 'coverUrl'],
    ['a cover over plain http', { coverUrl: 'http://evil.example/pixel.png' }, 'coverUrl'],
    ['a cover path that leaves /uploads', { coverUrl: '/uploads/../src/app.js' }, 'coverUrl'],
    [
      'a cover in /uploads that is no image',
      { coverUrl: '/uploads/recipes/page.html' },
      'coverUrl',
    ],
  ])('returns 400 for %s and saves nothing', async (_, body, field) => {
    const res = await post({ title: 'Valid title', ...body });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
    expect(fields(res)).toEqual([field]);
    expect(await recipeCount()).toBe(0);
  });

  it('uses the same message for a missing and an empty title', async () => {
    const missing = await post({});
    const empty = await post({ title: '' });
    expect(missing.body.error.details).toEqual([{ field: 'title', message: 'Title is required' }]);
    expect(empty.body.error.details).toEqual(missing.body.error.details);
  });

  it('returns 400 (not 500) when the body is not an object', async () => {
    const res = await post([{ title: 'Soup' }]);
    expect(res.status).toBe(400);
    expect(await recipeCount()).toBe(0);
  });
});
