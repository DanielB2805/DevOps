// Single source of truth for the recipe card format (lists AND detail pages),
// matching RecipeCard in docs/API.md. Every endpoint that returns recipes uses
// recipeCardSelect() + toRecipeCard(), so they all return exactly the same shape.

// Which recipes may a viewer see? Public + published, plus their own (drafts/private).
export const visibleTo = (viewerId) => ({
  OR: [
    { visibility: 'public', publishedAt: { not: null } },
    ...(viewerId ? [{ authorId: viewerId }] : []),
  ],
});

// viewerId = req.user?.id (undefined for anonymous visitors)
export const recipeCardSelect = (viewerId) => ({
  id: true,
  title: true,
  description: true,
  coverUrl: true,
  prepMinutes: true,
  cookMinutes: true,
  servings: true,
  difficulty: true,
  visibility: true,
  publishedAt: true,
  updatedAt: true,
  author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
  categories: {
    select: { category: { select: { id: true, name: true, slug: true, type: true } } },
  },
  _count: { select: { likes: true, comments: true } },
  // only the viewer's own like row (0 or 1 rows) -> becomes isLiked
  likes: viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false,
});

function totalMinutes({ prepMinutes, cookMinutes }) {
  if (prepMinutes == null && cookMinutes == null) return null;
  return (prepMinutes ?? 0) + (cookMinutes ?? 0);
}

export function toRecipeCard({ _count, likes, categories, ...recipe }) {
  return {
    ...recipe,
    totalMinutes: totalMinutes(recipe),
    categories: categories.map((c) => c.category),
    stats: { likes: _count.likes, comments: _count.comments },
    // isLiked only when a token is sent (docs/API.md, RecipeCard); guests have no `likes` here
    ...(Array.isArray(likes) && { isLiked: likes.length > 0 }),
  };
}
