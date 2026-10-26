import { prisma } from '../config/prisma.js';

// Only published, public recipes show up in lists (docs/API.md, GET /recipes)
const PUBLIC_WHERE = { publishedAt: { not: null }, visibility: 'public' };

// Relations needed to build a RecipeCard. With a userId, also load that user's like.
const cardInclude = (userId) => ({
    author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
    categories: { select: { category: { select: { id: true, name: true, slug: true, type: true } } } },
    _count: { select: { likes: true, comments: true } },
    ...(userId && { likes: { where: { userId }, select: { userId: true } } }),
});

function totalMinutes({ prepMinutes, cookMinutes }) {
    if (prepMinutes == null && cookMinutes == null) return null;
    return (prepMinutes ?? 0) + (cookMinutes ?? 0);
}

function toCard(recipe, userId) {
    return {
        id: recipe.id,
        title: recipe.title,
        description: recipe.description,
        coverUrl: recipe.coverUrl,
        prepMinutes: recipe.prepMinutes,
        cookMinutes: recipe.cookMinutes,
        totalMinutes: totalMinutes(recipe),
        servings: recipe.servings,
        difficulty: recipe.difficulty,
        visibility: recipe.visibility,
        categories: recipe.categories.map((rc) => rc.category),
        author: recipe.author,
        stats: { likes: recipe._count.likes, comments: recipe._count.comments },
        ...(userId && { isLiked: recipe.likes.length > 0 }), // only when a token was sent
        publishedAt: recipe.publishedAt,
        updatedAt: recipe.updatedAt,
    };
}

export async function listRecipes({ page, limit }, userId) {
    const [recipes, total] = await Promise.all([
        prisma.recipe.findMany({
            where: PUBLIC_WHERE,
            include: cardInclude(userId),
            orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }], // id keeps pages stable on equal dates
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.recipe.count({ where: PUBLIC_WHERE }),
    ]);
    return { items: recipes.map((r) => toCard(r, userId)), total, page, limit };
}
