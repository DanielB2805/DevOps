// Single source of truth for the recipe card format (lists AND detail pages).
// Daniel's recipe list should use recipeCardSelect() + toRecipeCard() too,
// so every endpoint returns exactly the same shape (and isLiked comes for free).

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
  publishedAt: true,
  createdAt: true,
  author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
  categories: {
    select: { category: { select: { id: true, name: true, slug: true, type: true } } },
  },
  _count: { select: { likes: true } },
  // only the viewer's own like row (0 or 1 rows) -> becomes isLiked
  likes: viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false,
});

export function toRecipeCard({ _count, likes, categories, ...recipe }) {
  return {
    ...recipe,
    categories: categories.map((c) => c.category),
    likeCount: _count.likes,
    isLiked: Array.isArray(likes) && likes.length > 0,
  };
}
