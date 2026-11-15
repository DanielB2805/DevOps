import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.js';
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

export async function listRecipes({ page, limit }, userId) {
  const [recipes, total] = await Promise.all([
    prisma.recipe.findMany({
      where: PUBLIC_WHERE,
      select: recipeCardSelect(userId),
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }], // id keeps pages stable on equal dates
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.recipe.count({ where: PUBLIC_WHERE }),
  ]);
  return { items: recipes.map(toRecipeCard), total, page, limit };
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

// Unknown category ids are a client mistake, so they count as a validation error
async function assertCategoriesExist(categoryIds) {
  const found = await prisma.category.count({ where: { id: { in: categoryIds } } });
  if (found !== categoryIds.length) {
    throw new AppError('Validation failed', 400, [
      { path: 'body.categoryIds', message: 'Unknown category' },
    ]);
  }
}

// Body is already validated (routes/recipes.routes.js). Everything is saved in one
// transaction, so a failure never leaves a recipe without its ingredients or steps.
export async function createRecipe(authorId, data) {
  const { categoryIds, ingredientSections, steps, publish, ...fields } = data;
  const uniqueCategoryIds = [...new Set(categoryIds)];
  await assertCategoriesExist(uniqueCategoryIds);

  const id = await prisma.$transaction(async (tx) => {
    const recipe = await tx.recipe.create({
      data: {
        ...fields,
        authorId,
        publishedAt: publish ? new Date() : null,
        categories: { create: uniqueCategoryIds.map((categoryId) => ({ categoryId })) },
        // The array order is the order; step numbers start at 1 (API.md)
        steps: {
          create: steps.map((step, i) => ({ position: i + 1, ...step })),
        },
      },
      select: { id: true },
    });

    // A section without a title holds ingredients without a section (section_id = NULL).
    // Ingredient positions count per section, like in the seed data.
    const ingredientRows = [];
    let unsectionedPosition = 0;
    for (const [position, section] of ingredientSections.entries()) {
      const sectionId = section.title
        ? (
            await tx.ingredientSection.create({
              data: { recipeId: recipe.id, title: section.title, position },
              select: { id: true },
            })
          ).id
        : null;
      section.ingredients.forEach((ingredient, i) => {
        ingredientRows.push({
          ...ingredient,
          recipeId: recipe.id,
          sectionId,
          position: sectionId ? i : unsectionedPosition++,
        });
      });
    }
    if (ingredientRows.length > 0) await tx.ingredient.createMany({ data: ingredientRows });

    return recipe.id;
  });

  // The author can always see their own recipe, drafts included
  return getRecipe(id, authorId);
}
