import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { Prisma } from '../generated/prisma/client.ts';
import { AppError } from '../middleware/error.js';
import { missingToPublish } from './recipeRules.js';
import { recipeCardSelect, toRecipeCard, visibleTo } from './recipeCard.js';

// Only published, public recipes show up in lists (docs/API.md, GET /recipes),
// so this is what an anonymous visitor may see, even when a token is sent
const PUBLIC_WHERE = visibleTo();

const toIngredient = ({ sectionId, quantity, ...ingredient }) => ({
  ...ingredient,
  quantity: quantity == null ? null : Number(quantity), // Decimal -> JSON number
});

// Ingredients without a section go into a leading { id: null, title: null } section,
// so the frontend only has to handle one shape.
function toSections(sections, ingredients) {
  const result = sections.map((section) => ({
    ...section,
    ingredients: ingredients.filter((i) => i.sectionId === section.id).map(toIngredient),
  }));
  const unsectioned = ingredients.filter((i) => i.sectionId == null);
  if (unsectioned.length > 0) {
    result.unshift({
      id: null,
      title: null,
      position: 0,
      ingredients: unsectioned.map(toIngredient),
    });
  }
  return result;
}

// Unknown category slugs are a client mistake (e.g. an old link), so they are a validation error
async function assertCategorySlugsExist(slugs) {
  const found = await prisma.category.findMany({
    where: { slug: { in: slugs } },
    select: { slug: true },
  });
  const unknown = slugs.filter((slug) => !found.some((c) => c.slug === slug));
  if (unknown.length > 0) {
    throw new AppError('Validation failed', 400, [
      { field: 'category', message: `Unknown category: ${unknown.join(', ')}` },
    ]);
  }
}

// % and _ are wildcards in ILIKE; a search for "50%" should find exactly that text
const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

// SQL conditions for the filters of GET /recipes (C-20). Every value is a query parameter.
function listConditions({ search, category, difficulty, maxTime, author }) {
  // Only published, public recipes show up in lists, also for logged-in users
  const conditions = [Prisma.sql`r.published_at IS NOT NULL`, Prisma.sql`r.visibility = 'public'`];
  if (search) conditions.push(Prisma.sql`r.title ILIKE ${`%${escapeLike(search)}%`}`);
  // Several difficulties: any of them (unlike categories, a recipe has only one)
  if (difficulty.length > 0) conditions.push(Prisma.sql`r.difficulty = ANY(${difficulty})`);
  if (author) conditions.push(Prisma.sql`r.author_id = ${author}::uuid`);
  if (maxTime !== undefined) {
    // Same total as totalMinutes in the response; recipes without any time are left out
    conditions.push(Prisma.sql`(r.prep_minutes IS NOT NULL OR r.cook_minutes IS NOT NULL)
      AND COALESCE(r.prep_minutes, 0) + COALESCE(r.cook_minutes, 0) <= ${maxTime}`);
  }
  if (category.length > 0) {
    // The recipe must have all of them: count how many of the wanted slugs it has
    conditions.push(Prisma.sql`(
      SELECT count(*) FROM recipe_categories rc JOIN categories c ON c.id = rc.category_id
      WHERE rc.recipe_id = r.id AND c.slug = ANY(${category})
    ) = ${category.length}`);
  }
  return Prisma.join(conditions, ' AND ');
}

// newest: by publishedAt. popular: most likes. trending: most likes in the last 7 days.
// Ties are ordered like newest, and the id keeps pages stable on equal values.
function listOrder(sort) {
  if (sort === 'newest') {
    return {
      join: Prisma.empty,
      groupBy: Prisma.empty,
      orderBy: Prisma.sql`r.published_at DESC, r.id ASC`,
    };
  }
  const since =
    sort === 'trending' ? Prisma.sql`AND l.created_at > now() - interval '7 days'` : Prisma.empty;
  return {
    join: Prisma.sql`LEFT JOIN likes l ON l.recipe_id = r.id ${since}`,
    groupBy: Prisma.sql`GROUP BY r.id`,
    orderBy: Prisma.sql`count(l.recipe_id) DESC, r.published_at DESC, r.id ASC`,
  };
}

export async function listRecipes({ page, limit, sort, ...filters }, userId) {
  if (filters.category.length > 0) await assertCategorySlugsExist(filters.category);

  const where = listConditions(filters);
  const order = listOrder(sort);
  const [rows, [{ total }]] = await Promise.all([
    prisma.$queryRaw`
      SELECT r.id FROM recipes r ${order.join}
      WHERE ${where} ${order.groupBy}
      ORDER BY ${order.orderBy}
      LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    prisma.$queryRaw`SELECT count(*)::int AS total FROM recipes r WHERE ${where}`,
  ]);

  // The cards themselves come from Prisma, in the same shape as everywhere else
  const ids = rows.map((row) => row.id);
  const recipes = await prisma.recipe.findMany({
    where: { id: { in: ids } },
    select: recipeCardSelect(userId),
  });
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const items = ids
    .map((id) => byId.get(id))
    .filter(Boolean) // deleted between the two queries
    .map(toRecipeCard);
  return { items, total, page, limit };
}

export async function getRecipe(id, userId) {
  // A malformed id can't exist, so it's a 404 like any other unknown recipe
  if (!z.guid().safeParse(id).success) throw new AppError('Recipe not found', 404);

  // Drafts and private recipes of others look like they don't exist (visibleTo)
  const recipe = await prisma.recipe.findFirst({
    where: { id, ...visibleTo(userId) },
    select: {
      ...recipeCardSelect(userId),
      cookNote: true,
      allowComments: true,
      createdAt: true,
      ingredientSections: {
        orderBy: { position: 'asc' },
        select: { id: true, title: true, position: true },
      },
      ingredients: {
        orderBy: { position: 'asc' },
        select: {
          id: true,
          sectionId: true,
          position: true,
          quantity: true,
          unit: true,
          name: true,
          note: true,
        },
      },
      steps: {
        orderBy: { position: 'asc' },
        select: { id: true, position: true, title: true, description: true },
      },
    },
  });
  if (!recipe) throw new AppError('Recipe not found', 404);

  const { ingredientSections, ingredients, ...card } = recipe;
  return {
    ...toRecipeCard(card),
    ingredientSections: toSections(ingredientSections, ingredients),
  };
}

// Unknown category ids are a client mistake, so they count as a validation error.
// A published recipe also needs a meal (breakfast, lunch, ...), so it shows up under the meal
// chips of the recipe list. Diets and dishes stay optional. Drafts need neither.
async function assertCategories(categoryIds, published, db = prisma) {
  const found = await db.category.findMany({
    where: { id: { in: categoryIds } },
    select: { type: true },
  });
  if (found.length !== categoryIds.length) {
    throw new AppError('Validation failed', 400, [
      { field: 'categoryIds', message: 'Unknown category' },
    ]);
  }
  if (published && !found.some((c) => c.type === 'meal')) {
    throw new AppError('Validation failed', 400, [
      { field: 'categoryIds', message: 'Choose a meal to publish' },
    ]);
  }
}

// The array order is the order; step numbers start at 1 (API.md)
const toStepRows = (steps) => steps.map((step, i) => ({ position: i + 1, ...step }));

// A section without a title holds ingredients without a section (section_id = NULL).
// Ingredient positions count per section, like in the seed data.
async function saveIngredients(tx, recipeId, ingredientSections) {
  const ingredientRows = [];
  let unsectionedPosition = 0;
  for (const [position, section] of ingredientSections.entries()) {
    const sectionId = section.title
      ? (
          await tx.ingredientSection.create({
            data: { recipeId, title: section.title, position },
            select: { id: true },
          })
        ).id
      : null;
    section.ingredients.forEach((ingredient, i) => {
      ingredientRows.push({
        ...ingredient,
        recipeId,
        sectionId,
        position: sectionId ? i : unsectionedPosition++,
      });
    });
  }
  if (ingredientRows.length > 0) await tx.ingredient.createMany({ data: ingredientRows });
}

// Body is already validated (routes/recipes.routes.js). Everything is saved in one
// transaction, so a failure never leaves a recipe without its ingredients or steps.
export async function createRecipe(authorId, data) {
  const { categoryIds, ingredientSections, steps, publish, ...fields } = data;
  const uniqueCategoryIds = [...new Set(categoryIds)];
  await assertCategories(uniqueCategoryIds, publish);

  const id = await prisma.$transaction(async (tx) => {
    const recipe = await tx.recipe.create({
      data: {
        ...fields,
        authorId,
        publishedAt: publish ? new Date() : null,
        categories: { create: uniqueCategoryIds.map((categoryId) => ({ categoryId })) },
        steps: { create: toStepRows(steps) },
      },
      select: { id: true },
    });

    await saveIngredients(tx, recipe.id, ingredientSections);

    return recipe.id;
  });

  // The author can always see their own recipe, drafts included
  return getRecipe(id, authorId);
}

// For PUT and DELETE, inside their transaction: locks the recipe, so changes at the same time run
// one after the other. Recipes the user can't see look like they don't exist (404, like getRecipe),
// public recipes of other users are 403.
async function lockOwnRecipe(tx, id, userId, action) {
  if (!z.guid().safeParse(id).success) throw new AppError('Recipe not found', 404);
  await tx.$queryRaw`SELECT 1 FROM recipes WHERE id = ${id}::uuid FOR UPDATE`;
  const recipe = await tx.recipe.findFirst({
    where: { id, ...visibleTo(userId) },
    select: { authorId: true, publishedAt: true },
  });
  if (!recipe) throw new AppError('Recipe not found', 404);
  if (recipe.authorId !== userId)
    throw new AppError(`You can only ${action} your own recipes`, 403);
  return recipe;
}

// Only the author may edit. Sections, ingredients, steps and categories are replaced completely.
export async function updateRecipe(id, userId, data) {
  const { categoryIds, ingredientSections, steps, publish, visibility, allowComments } = data;

  await prisma.$transaction(async (tx) => {
    const recipe = await lockOwnRecipe(tx, id, userId, 'edit');

    const published = publish ?? recipe.publishedAt !== null;
    const missing = published ? missingToPublish(data) : [];
    if (missing.length > 0) throw new AppError('Validation failed', 400, missing);

    const uniqueCategoryIds = [...new Set(categoryIds)];
    await assertCategories(uniqueCategoryIds, published, tx);

    // Ingredients first: they point to the sections
    await tx.ingredient.deleteMany({ where: { recipeId: id } });
    await tx.ingredientSection.deleteMany({ where: { recipeId: id } });
    await tx.step.deleteMany({ where: { recipeId: id } });
    await tx.recipeCategory.deleteMany({ where: { recipeId: id } });

    await tx.recipe.update({
      where: { id },
      data: {
        title: data.title,
        // Left out means empty (Prisma would skip undefined and keep the old value)
        description: data.description ?? null,
        coverUrl: data.coverUrl ?? null,
        prepMinutes: data.prepMinutes ?? null,
        cookMinutes: data.cookMinutes ?? null,
        servings: data.servings ?? null,
        difficulty: data.difficulty ?? null,
        cookNote: data.cookNote ?? null,
        // Left out means unchanged
        visibility,
        allowComments,
        // Editing a published recipe doesn't move it to the top of the list again
        publishedAt: published ? (recipe.publishedAt ?? new Date()) : null,
        categories: { create: uniqueCategoryIds.map((categoryId) => ({ categoryId })) },
        steps: { create: toStepRows(steps) },
      },
    });
    await saveIngredients(tx, id, ingredientSections);
  });

  return getRecipe(id, userId);
}

// Only the author may delete. The database deletes sections, ingredients, steps, categories, likes,
// comments and collection entries with it; shopping list items stay without the recipe (schema.prisma).
// The cover image is kept: coverUrl comes from the client and could point to someone else's image.
export async function deleteRecipe(id, userId) {
  await prisma.$transaction(async (tx) => {
    await lockOwnRecipe(tx, id, userId, 'delete');
    await tx.recipe.delete({ where: { id } });
  });
}
