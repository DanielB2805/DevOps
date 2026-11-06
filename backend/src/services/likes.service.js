import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.js';
import { recipeCardSelect, toRecipeCard, visibleTo } from './recipeCard.js';

const countLikes = (recipeId) => prisma.like.count({ where: { recipeId } });

export async function likeRecipe(userId, recipeId) {
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, ...visibleTo(userId) },
    select: { id: true },
  });
  if (!recipe) throw new AppError('Recipe not found', 404);

  // skipDuplicates = "ON CONFLICT DO NOTHING": liking twice is fine, even at the same moment
  await prisma.like.createMany({ data: [{ userId, recipeId }], skipDuplicates: true });
  return { isLiked: true, likeCount: await countLikes(recipeId) };
}

export async function unlikeRecipe(userId, recipeId) {
  // A recipe that was liked earlier can always be un-liked, even if it went private since
  const recipe = await prisma.recipe.findFirst({
    where: {
      id: recipeId,
      OR: [...visibleTo(userId).OR, { likes: { some: { userId } } }],
    },
    select: { id: true },
  });
  if (!recipe) throw new AppError('Recipe not found', 404);

  await prisma.like.deleteMany({ where: { userId, recipeId } }); // 0 rows is fine
  return { isLiked: false, likeCount: await countLikes(recipeId) };
}

export async function listLikedRecipes(userId, { page, limit }) {
  // Liked recipes that became private or unpublished (by someone else) disappear from the list
  const where = { userId, recipe: visibleTo(userId) };

  const [total, rows] = await Promise.all([
    prisma.like.count({ where }),
    prisma.like.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { recipeId: 'asc' }], // most recently liked first
      skip: (page - 1) * limit,
      take: limit,
      select: { recipe: { select: recipeCardSelect(userId) } },
    }),
  ]);

  return {
    items: rows.map((row) => toRecipeCard(row.recipe)),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}
