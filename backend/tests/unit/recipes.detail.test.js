import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { UNKNOWN_UUID, bearer, createRecipe, createUser } from './helpers.js';

let author;
let other;

const get = (id, user) => {
  const req = request(app).get(`/api/recipes/${id}`);
  return user ? req.set(bearer(user)) : req;
};

beforeEach(async () => {
  author = await createUser({ firstName: 'Lena', lastName: 'Hofer' });
  other = await createUser();
});

describe('GET /api/recipes/:id (C-05): who can see a recipe', () => {
  it('shows a published public recipe to everyone, also without a login', async () => {
    const recipe = await createRecipe(author);
    for (const user of [undefined, other, author]) {
      const res = await get(recipe.id, user);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(recipe.id);
    }
  });

  it.each([
    ['a draft', { publishedAt: null }],
    ['a private recipe', { visibility: 'private' }],
    ['a private draft', { visibility: 'private', publishedAt: null }],
  ])('shows %s only to its author', async (_, overrides) => {
    const recipe = await createRecipe(author, overrides);
    expect((await get(recipe.id)).status).toBe(404);
    expect((await get(recipe.id, other)).status).toBe(404);
    expect((await get(recipe.id, author)).status).toBe(200);
  });

  it('answers a hidden recipe exactly like one that does not exist', async () => {
    const draft = await createRecipe(author, { publishedAt: null });
    const hidden = await get(draft.id, other);
    const unknown = await get(UNKNOWN_UUID, other);
    expect(hidden.status).toBe(404);
    expect(hidden.body).toEqual(unknown.body);
    expect(unknown.body.error.message).toBe('Recipe not found');
  });

  it.each([
    ['not a uuid', 'abc'],
    ['a number', '123'],
    ['SQL in the id', "1' OR '1'='1"],
    ['almost a uuid', `${UNKNOWN_UUID}0`],
  ])('returns 404 (not 500) for an id that is %s', async (_, id) => {
    const res = await get(encodeURIComponent(id));
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Recipe not found');
  });

  // optionalAuth: a token that is sent but invalid is 401, so the client refreshes it
  // instead of silently showing guest data
  it('returns 401 for an invalid token, even on a public recipe', async () => {
    const recipe = await createRecipe(author);
    const res = await request(app)
      .get(`/api/recipes/${recipe.id}`)
      .set('Authorization', 'Bearer not-a-token');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/recipes/:id (C-05): content', () => {
  it('returns the RecipeDetail format from docs/API.md', async () => {
    const recipe = await createRecipe(author, {
      description: 'Chewy noodles',
      coverUrl: '/uploads/recipes/udon.webp',
      prepMinutes: 10,
      cookMinutes: 15,
      servings: 2,
      difficulty: 'easy',
      cookNote: 'Enjoy',
      allowComments: false,
    });
    const res = await get(recipe.id);
    expect(Object.keys(res.body).sort()).toEqual(
      [
        'allowComments',
        'author',
        'categories',
        'cookMinutes',
        'cookNote',
        'coverUrl',
        'createdAt',
        'description',
        'difficulty',
        'id',
        'ingredientSections',
        'prepMinutes',
        'publishedAt',
        'servings',
        'stats',
        'steps',
        'title',
        'totalMinutes',
        'updatedAt',
        'visibility',
      ].sort(),
    );
    expect(res.body).toMatchObject({
      title: 'Test recipe',
      totalMinutes: 25,
      cookNote: 'Enjoy',
      allowComments: false,
      author: { id: author.id, firstName: 'Lena', lastName: 'Hofer', avatarUrl: null },
    });
    // no private author data
    expect(res.body.author).not.toHaveProperty('email');
    expect(res.body.author).not.toHaveProperty('passwordHash');
  });

  it('includes isLiked only when a token is sent', async () => {
    const recipe = await createRecipe(author);
    await prisma.like.create({ data: { userId: other.id, recipeId: recipe.id } });
    expect((await get(recipe.id)).body).not.toHaveProperty('isLiked');
    expect((await get(recipe.id, other)).body.isLiked).toBe(true);
    expect((await get(recipe.id, author)).body.isLiked).toBe(false);
  });

  it('counts likes and comments', async () => {
    const recipe = await createRecipe(author);
    await prisma.like.create({ data: { userId: other.id, recipeId: recipe.id } });
    await prisma.like.create({ data: { userId: author.id, recipeId: recipe.id } });
    await prisma.comment.create({ data: { recipeId: recipe.id, authorId: other.id, body: 'Yum' } });
    expect((await get(recipe.id)).body.stats).toEqual({ likes: 2, comments: 1 });
  });

  it('returns sections, ingredients and steps by position, not by the order they were saved', async () => {
    const recipe = await createRecipe(author);
    // saved in the "wrong" order on purpose
    const sauce = await prisma.ingredientSection.create({
      data: { recipeId: recipe.id, title: 'Sauce', position: 2 },
    });
    const topping = await prisma.ingredientSection.create({
      data: { recipeId: recipe.id, title: 'Topping', position: 1 },
    });
    await prisma.ingredient.createMany({
      data: [
        { recipeId: recipe.id, sectionId: sauce.id, position: 1, name: 'garlic' },
        {
          recipeId: recipe.id,
          sectionId: sauce.id,
          position: 0,
          name: 'soy sauce',
          quantity: '2.50',
        },
        { recipeId: recipe.id, sectionId: topping.id, position: 0, name: 'sesame' },
        { recipeId: recipe.id, sectionId: null, position: 1, name: 'water' },
        { recipeId: recipe.id, sectionId: null, position: 0, name: 'udon', quantity: 400 },
      ],
    });
    await prisma.step.createMany({
      data: [
        { recipeId: recipe.id, position: 2, description: 'Second' },
        { recipeId: recipe.id, position: 1, description: 'First' },
      ],
    });

    const { body } = await get(recipe.id);
    expect(body.ingredientSections.map((s) => [s.id === null, s.title])).toEqual([
      [true, null], // ingredients without a section come first
      [false, 'Topping'],
      [false, 'Sauce'],
    ]);
    expect(body.ingredientSections.map((s) => s.ingredients.map((i) => i.name))).toEqual([
      ['udon', 'water'],
      ['sesame'],
      ['soy sauce', 'garlic'],
    ]);
    expect(body.ingredientSections[0].ingredients[0].quantity).toBe(400);
    expect(body.ingredientSections[2].ingredients[0].quantity).toBe(2.5);
    expect(body.ingredientSections[0].ingredients[1].quantity).toBeNull();
    expect(body.steps.map((s) => [s.position, s.description])).toEqual([
      [1, 'First'],
      [2, 'Second'],
    ]);
  });

  it('has no leading empty section when every ingredient has a section', async () => {
    const recipe = await createRecipe(author);
    const section = await prisma.ingredientSection.create({
      data: { recipeId: recipe.id, title: 'Dough', position: 0 },
    });
    await prisma.ingredient.create({
      data: { recipeId: recipe.id, sectionId: section.id, position: 0, name: 'flour' },
    });
    const { body } = await get(recipe.id);
    expect(body.ingredientSections.map((s) => s.title)).toEqual(['Dough']);
  });
});
