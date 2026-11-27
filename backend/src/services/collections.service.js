import { prisma } from '../config/prisma.js';
import { pageArgs } from '../utils/pagination.js';
import { visibleTo } from './recipeCard.js';
import { assertUserExists, userSummarySelect } from './users.service.js';

// Collection format from docs/API.md. Recipes the viewer may not see (drafts / private
// recipes of others) are neither counted nor used as preview covers.
export const collectionSelect = (viewerId) => ({
  id: true,
  name: true,
  description: true,
  isPublic: true,
  createdAt: true,
  owner: { select: userSummarySelect() },
  _count: { select: { recipes: { where: { recipe: visibleTo(viewerId) } } } },
  recipes: {
    where: { recipe: { ...visibleTo(viewerId), coverUrl: { not: null } } },
    orderBy: { addedAt: 'desc' },
    take: 4,
    select: { recipe: { select: { coverUrl: true } } },
  },
});

export const toCollection = ({ _count, recipes, ...collection }) => ({
  ...collection,
  recipeCount: _count.recipes,
  previewCovers: recipes.map((r) => r.recipe.coverUrl),
});

// GET /users/:id/collections: other users only see public collections
export async function listUserCollections(ownerId, viewerId, query) {
  await assertUserExists(ownerId);
  const where = { ownerId, ...(ownerId !== viewerId && { isPublic: true }) };
  const [total, rows] = await Promise.all([
    prisma.collection.count({ where }),
    prisma.collection.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...pageArgs(query),
      select: collectionSelect(viewerId),
    }),
  ]);
  return { items: rows.map(toCollection), total, page: query.page, limit: query.limit };
}
