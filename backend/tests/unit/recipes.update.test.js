import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { UNKNOWN_UUID, bearer, createUser } from './helpers.js';

// Everything that publishing needs, except the meal category (it only exists per test)
const recipeFields = {
  title: 'Udon',
  description: 'Chewy noodles',
  coverUrl: '/uploads/recipes/a.webp',
  prepMinutes: 10,
  cookMinutes: 15,
  servings: 2,
  difficulty: 'easy',
  cookNote: 'Enjoy',
  ingredientSections: [
    { title: null, ingredients: [{ quantity: 400, unit: 'g', name: 'udon' }] },
    { title: 'Sauce', ingredients: [{ name: 'soy sauce' }, { name: 'garlic', note: 'sliced' }] },
  ],
  steps: [{ title: 'Boil', description: 'Boil it.' }, { description: 'Eat it.' }],
};

let author;
let other;
let categories; // dinner (meal), vegan (diet), noodles (dish)
let complete;

const create = async (body) => {
  const res = await request(app).post('/api/recipes').set(bearer(author)).send(body);
  expect(res.status).toBe(201);
  return res.body;
};
const put = (id, body, user = author) =>
  request(app).put(`/api/recipes/${id}`).set(bearer(user)).send(body);
const fields = (res) => res.body.error.details.map((d) => d.field).sort();

beforeEach(async () => {
  author = await createUser();
  other = await createUser();
  categories = [];
  for (const [slug, type] of [
    ['dinner', 'meal'],
    ['vegan', 'diet'],
    ['noodles', 'dish'],
  ]) {
    categories.push(await prisma.category.create({ data: { name: slug, slug, type } }));
  }
  complete = { ...recipeFields, categoryIds: [categories[0].id] };
});

describe('PUT /api/recipes/:id (C-16): access', () => {
  it('returns 401 without a login', async () => {
    const { id } = await create(complete);
    expect((await request(app).put(`/api/recipes/${id}`).send(complete)).status).toBe(401);
  });

  it('returns 403 for a public recipe of someone else and changes nothing', async () => {
    const { id } = await create({ ...complete, publish: true });
    expect((await put(id, { ...complete, title: 'Stolen' }, other)).status).toBe(403);
    const saved = await prisma.recipe.findUnique({ where: { id }, include: { ingredients: true } });
    expect(saved.title).toBe('Udon');
    expect(saved.ingredients).toHaveLength(3);
  });

  it('returns 404 for drafts and private recipes of someone else', async () => {
    const draft = await create(complete);
    const secret = await create({ ...complete, publish: true, visibility: 'private' });
    expect((await put(draft.id, complete, other)).status).toBe(404);
    expect((await put(secret.id, complete, other)).status).toBe(404);
  });

  it('returns 404 for unknown and malformed ids', async () => {
    expect((await put(UNKNOWN_UUID, complete)).status).toBe(404);
    expect((await put('1', complete)).status).toBe(404);
  });
});

describe('PUT /api/recipes/:id (C-16): content', () => {
  it('lets the author change everything and leaves no old rows behind', async () => {
    const old = await create({ ...complete, categoryIds: [categories[0].id, categories[1].id] });
    const res = await put(old.id, {
      title: 'Ramen',
      description: 'New',
      coverUrl: '/uploads/recipes/b.webp',
      prepMinutes: 1,
      cookMinutes: 2,
      servings: 3,
      difficulty: 'hard',
      cookNote: 'Hot',
      visibility: 'private',
      allowComments: false,
      categoryIds: [categories[1].id, categories[2].id, categories[2].id],
      ingredientSections: [
        { title: 'Broth', ingredients: [{ quantity: 1.5, unit: 'l', name: 'stock' }] },
        { title: null, ingredients: [{ name: 'egg' }] },
      ],
      steps: [{ description: 'Only step' }],
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: old.id,
      title: 'Ramen',
      description: 'New',
      coverUrl: '/uploads/recipes/b.webp',
      prepMinutes: 1,
      cookMinutes: 2,
      totalMinutes: 3,
      servings: 3,
      difficulty: 'hard',
      cookNote: 'Hot',
      visibility: 'private',
      allowComments: false,
      publishedAt: null,
      createdAt: old.createdAt,
    });
    expect(res.body.categories.map((c) => c.slug).sort()).toEqual(['noodles', 'vegan']);
    expect(res.body.ingredientSections.map((s) => [s.title, s.ingredients[0].name])).toEqual([
      [null, 'egg'],
      ['Broth', 'stock'],
    ]);
    expect(res.body.ingredientSections[1].ingredients[0].quantity).toBe(1.5);
    expect(res.body.steps.map((s) => [s.position, s.title, s.description])).toEqual([
      [1, null, 'Only step'],
    ]);
    expect(await prisma.ingredient.count()).toBe(2);
    expect(await prisma.ingredientSection.count()).toBe(1);
    expect(await prisma.step.count()).toBe(1);
    expect(await prisma.recipeCategory.count()).toBe(2);
  });

  it('empties fields that are left out, but never changes the visibility by accident', async () => {
    const { id } = await create({ ...complete, visibility: 'private', allowComments: false });
    const res = await put(id, { title: 'Only a title' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      description: null,
      coverUrl: null,
      prepMinutes: null,
      cookMinutes: null,
      servings: null,
      difficulty: null,
      cookNote: null,
      ingredientSections: [],
      steps: [],
      visibility: 'private',
      allowComments: false,
    });
  });

  it('keeps likes and comments, does not touch other recipes and ignores authorId', async () => {
    const { id } = await create({ ...complete, publish: true });
    const second = await create(complete);
    await prisma.like.create({ data: { userId: other.id, recipeId: id } });
    await prisma.comment.create({ data: { authorId: other.id, recipeId: id, body: 'Yum' } });
    const res = await put(id, { ...complete, steps: [{ description: 'x' }], authorId: other.id });
    expect(res.body.stats).toEqual({ likes: 1, comments: 1 });
    expect(res.body.author.id).toBe(author.id);
    expect(await prisma.step.count({ where: { recipeId: second.id } })).toBe(2);
    expect(await prisma.ingredient.count({ where: { recipeId: second.id } })).toBe(3);
  });

  it('validates the body like POST', async () => {
    const { id } = await create(complete);
    const res = await put(id, { title: ' ', servings: 0, steps: [{ title: 'x' }] });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['servings', 'steps.0.description', 'title']);
  });

  it('changes nothing if a category does not exist', async () => {
    const { id } = await create(complete);
    const res = await put(id, { ...complete, title: 'New', categoryIds: [999999] });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['categoryIds']);
    expect((await prisma.recipe.findUnique({ where: { id } })).title).toBe('Udon');
  });

  it('keeps the old recipe if saving fails halfway', async () => {
    const { id } = await create(complete);
    // a NUL character passes the validation, but Postgres rejects it when the ingredients are saved
    const res = await put(id, {
      ...complete,
      title: 'Half',
      ingredientSections: [{ ingredients: [{ name: 'a\u0000b' }] }],
    });
    expect(res.status).toBe(500);
    const saved = await prisma.recipe.findUnique({
      where: { id },
      include: { ingredients: true, ingredientSections: true, steps: true },
    });
    expect(saved.title).toBe('Udon');
    expect([saved.ingredients, saved.ingredientSections, saved.steps].map((x) => x.length)).toEqual(
      [3, 1, 2],
    );
  });

  it('does not mix up several saves at the same time', async () => {
    const { id } = await create(complete);
    const results = await Promise.all(
      [1, 2, 3, 4].map((n) =>
        put(id, {
          title: `v${n}`,
          categoryIds: [categories[0].id],
          ingredientSections: [{ title: `s${n}`, ingredients: [{ name: `i${n}` }] }],
          steps: [{ description: `d${n}` }],
        }),
      ),
    );
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    const saved = await prisma.recipe.findUnique({
      where: { id },
      include: { ingredients: true, ingredientSections: true, steps: true },
    });
    const n = saved.title.slice(1);
    expect(saved.ingredients.map((x) => x.name)).toEqual([`i${n}`]);
    expect(saved.ingredientSections.map((x) => x.title)).toEqual([`s${n}`]);
    expect(saved.steps.map((x) => x.description)).toEqual([`d${n}`]);
  });
});

describe('PUT /api/recipes/:id (C-16): publishing', () => {
  it('publishes a complete draft', async () => {
    const { id } = await create(complete);
    const res = await put(id, { ...complete, publish: true });
    expect(res.status).toBe(200);
    expect(res.body.publishedAt).not.toBeNull();
    expect((await request(app).get(`/api/recipes/${id}`)).status).toBe(200);
  });

  it('refuses to publish an incomplete draft', async () => {
    const { id } = await create({ title: 'Draft' });
    const res = await put(id, { title: 'Draft', publish: true });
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
  });

  it('turns a published recipe back into a draft, which may be incomplete', async () => {
    const { id } = await create({ ...complete, publish: true });
    const res = await put(id, { title: 'Draft again', publish: false });
    expect(res.status).toBe(200);
    expect(res.body.publishedAt).toBeNull();
    expect((await request(app).get(`/api/recipes/${id}`)).status).toBe(404);
  });

  it.each([[undefined], [true]])(
    'keeps publishedAt when edited with publish %s',
    async (publish) => {
      const { id, publishedAt } = await create({ ...complete, publish: true });
      const res = await put(id, { ...complete, title: 'Edited', publish });
      expect(res.status).toBe(200);
      expect(res.body.publishedAt).toBe(publishedAt);
    },
  );

  it('keeps a draft a draft without publish', async () => {
    const { id } = await create(complete);
    expect((await put(id, complete)).body.publishedAt).toBeNull();
  });

  it('refuses to make a published recipe incomplete, even without publish', async () => {
    const { id } = await create({ ...complete, publish: true });
    const res = await put(id, { ...complete, steps: [] });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['steps']);
    expect(await prisma.step.count({ where: { recipeId: id } })).toBe(2);
  });

  it('refuses to publish a draft without a meal', async () => {
    const { id } = await create({ ...complete, categoryIds: [] });
    const res = await put(id, { ...complete, categoryIds: [categories[1].id], publish: true });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([
      { field: 'categoryIds', message: 'Choose a meal to publish' },
    ]);
    expect((await prisma.recipe.findUnique({ where: { id } })).publishedAt).toBeNull();
  });

  it('refuses to remove the meal from a published recipe, even without publish', async () => {
    const { id } = await create({ ...complete, publish: true });
    const res = await put(id, { ...complete, categoryIds: [categories[2].id] });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['categoryIds']);
    const saved = await prisma.recipeCategory.findMany({ where: { recipeId: id } });
    expect(saved.map((c) => c.categoryId)).toEqual([categories[0].id]);
  });

  it('lets a recipe without a meal become a draft again', async () => {
    const { id } = await create({ ...complete, publish: true });
    const res = await put(id, { ...complete, categoryIds: [], publish: false });
    expect(res.status).toBe(200);
    expect(res.body.publishedAt).toBeNull();
  });
});
