import { prisma } from '../config/prisma.js';
import { recipeCardSelect, toRecipeCard, visibleTo } from './recipeCard.js';

// Only published, public recipes show up in lists (docs/API.md, GET /recipes),
// so this is what an anonymous visitor may see, even when a token is sent
const PUBLIC_WHERE = visibleTo();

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
