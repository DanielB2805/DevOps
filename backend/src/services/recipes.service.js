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
