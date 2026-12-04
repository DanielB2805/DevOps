import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { UNKNOWN_UUID, bearer, createUser } from './helpers.js';

let author;
let other;
let category;

// A recipe with everything that hangs on it: sections, ingredients, steps, a category, likes,
// a comment with a reply and a like, a collection entry and a shopping list item
async function createFull(overrides = {}) {
  const recipe = await prisma.recipe.create({
    data: {
      authorId: author.id,
      title: 'Udon',
      coverUrl: '/uploads/recipes/a.webp',
      publishedAt: new Date(),
      ...overrides,
      categories: { create: [{ categoryId: category.id }] },
      steps: { create: [{ position: 1, description: 'Boil' }] },
    },
  });
  const section = await prisma.ingredientSection.create({
    data: { recipeId: recipe.id, title: 'Sauce', position: 1 },
  });
  await prisma.ingredient.createMany({
    data: [
      { recipeId: recipe.id, position: 0, name: 'udon' },
      { recipeId: recipe.id, sectionId: section.id, position: 0, name: 'soy sauce' },
    ],
  });
  await prisma.like.create({ data: { userId: other.id, recipeId: recipe.id } });
  const comment = await prisma.comment.create({
    data: { recipeId: recipe.id, authorId: other.id, body: 'Yum' },
  });
  await prisma.comment.create({
    data: { recipeId: recipe.id, authorId: author.id, parentId: comment.id, body: 'Thanks' },
  });
  await prisma.commentLike.create({ data: { userId: author.id, commentId: comment.id } });
  const collection = await prisma.collection.create({ data: { ownerId: other.id, name: 'Faves' } });
  await prisma.collectionRecipe.create({
    data: { collectionId: collection.id, recipeId: recipe.id },
  });
  await prisma.shoppingListItem.create({
    data: { userId: other.id, recipeId: recipe.id, name: 'udon' },
  });
  return recipe;
}

const del = (id, user = author) => request(app).delete(`/api/recipes/${id}`).set(bearer(user));

const counts = async () => ({
  recipes: await prisma.recipe.count(),
  sections: await prisma.ingredientSection.count(),
  ingredients: await prisma.ingredient.count(),
  steps: await prisma.step.count(),
  recipeCategories: await prisma.recipeCategory.count(),
  likes: await prisma.like.count(),
  comments: await prisma.comment.count(),
  commentLikes: await prisma.commentLike.count(),
  collectionRecipes: await prisma.collectionRecipe.count(),
  shoppingItems: await prisma.shoppingListItem.count(),
});

beforeEach(async () => {
  author = await createUser();
  other = await createUser();
  category = await prisma.category.create({
    data: { name: 'Dinner', slug: 'dinner', type: 'meal' },
  });
});

describe('DELETE /api/recipes/:id (C-17)', () => {
  it('deletes the recipe and everything on it, and keeps everything else', async () => {
    const recipe = await createFull();
    const kept = await createFull({ title: 'Kept' });
    const before = await counts();

    const res = await del(recipe.id);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');

    // every count drops by the rows of one recipe, the other recipe keeps all of its rows
    expect(await counts()).toEqual({
      recipes: before.recipes - 1,
      sections: before.sections - 1,
      ingredients: before.ingredients - 2,
      steps: before.steps - 1,
      recipeCategories: before.recipeCategories - 1,
      likes: before.likes - 1,
      comments: before.comments - 2,
      commentLikes: before.commentLikes - 1,
      collectionRecipes: before.collectionRecipes - 1,
      shoppingItems: before.shoppingItems,
    });
    expect(await prisma.ingredient.count({ where: { recipeId: kept.id } })).toBe(2);
    expect(await prisma.comment.count({ where: { recipeId: kept.id } })).toBe(2);

    // the shopping list item stays, without the recipe
    const items = await prisma.shoppingListItem.findMany({ orderBy: { id: 'asc' } });
    expect(items.map((i) => i.recipeId)).toEqual([null, kept.id]);

    // users, categories and collections are not touched
    expect(await prisma.user.count()).toBe(2);
    expect(await prisma.category.count()).toBe(1);
    expect(await prisma.collection.count()).toBe(2);

    expect((await request(app).get(`/api/recipes/${recipe.id}`)).status).toBe(404);
  });

  it('lets the author delete a draft and a private recipe', async () => {
    const draft = await createFull({ publishedAt: null });
    const secret = await createFull({ visibility: 'private' });
    expect((await del(draft.id)).status).toBe(204);
    expect((await del(secret.id)).status).toBe(204);
    expect(await prisma.recipe.count()).toBe(0);
  });

  it('returns 401 without a login', async () => {
    const recipe = await createFull();
    expect((await request(app).delete(`/api/recipes/${recipe.id}`)).status).toBe(401);
    expect(await prisma.recipe.count()).toBe(1);
  });

  it('returns 403 for a public recipe of someone else and deletes nothing', async () => {
    const recipe = await createFull();
    const before = await counts();
    const res = await del(recipe.id, other);
    expect(res.status).toBe(403);
    expect(res.body.error.message).toBe('You can only delete your own recipes');
    expect(await counts()).toEqual(before);
  });

  it('returns 404 for drafts and private recipes of someone else', async () => {
    const draft = await createFull({ publishedAt: null });
    const secret = await createFull({ visibility: 'private' });
    expect((await del(draft.id, other)).status).toBe(404);
    expect((await del(secret.id, other)).status).toBe(404);
    expect(await prisma.recipe.count()).toBe(2);
  });

  it('returns 404 for unknown and malformed ids, and when deleting twice', async () => {
    const recipe = await createFull();
    expect((await del(UNKNOWN_UUID)).status).toBe(404);
    expect((await del('1')).status).toBe(404);
    expect((await del(recipe.id)).status).toBe(204);
    expect((await del(recipe.id)).status).toBe(404);
  });

  it('deletes only once when two requests arrive at the same time', async () => {
    const recipe = await createFull();
    const statuses = (await Promise.all([del(recipe.id), del(recipe.id)])).map((r) => r.status);
    expect(statuses.sort()).toEqual([204, 404]);
  });
});
