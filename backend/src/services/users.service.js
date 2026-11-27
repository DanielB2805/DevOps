import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.js';
import { isUuid } from '../utils/ids.js';
import { pageArgs } from '../utils/pagination.js';
import { recipeCardSelect, toRecipeCard } from './recipeCard.js';
import { saveImage, deleteImage } from './storage.service.js';

// Only these recipes count publicly (drafts and private recipes stay hidden)
const visibleRecipes = { visibility: 'public', publishedAt: { not: null } };

const categorySelect = { id: true, name: true, slug: true, type: true };

const notFound = () => new AppError('User not found', 404);

// ---------- Shared user formats (docs/API.md, Shared objects) ----------

// UserSummary. With a viewer, the viewer's own follow row (0 or 1) is loaded -> isFollowing.
export const userSummarySelect = (viewerId) => ({
  id: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
  ...(viewerId && {
    followers: { where: { followerId: viewerId }, select: { followerId: true } },
  }),
});

export const toUserSummary = ({ followers, ...user }) => ({
  ...user,
  ...(followers && { isFollowing: followers.length > 0 }),
});

// CurrentUser: the logged-in user incl. private fields. "select" is a whitelist,
// so the password hash can never end up in a response.
export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      bio: true,
      avatarUrl: true,
      coverUrl: true,
      createdAt: true,
      updatedAt: true,
      dietPreferences: {
        orderBy: { category: { name: 'asc' } },
        select: { category: { select: categorySelect } },
      },
    },
  });
  if (!user) throw new AppError('Authentication required', 401); // account was deleted
  const { dietPreferences, ...rest } = user;
  return { ...rest, dietPreferences: dietPreferences.map((d) => d.category) };
}

// Throws 400 unless every id is a category with type 'diet'
export async function assertDietCategories(categoryIds, field) {
  const found = await prisma.category.count({ where: { id: { in: categoryIds }, type: 'diet' } });
  if (found !== categoryIds.length) {
    throw new AppError('Validation failed', 400, [
      { field, message: 'Only diet categories are allowed' },
    ]);
  }
}

export async function assertUserExists(id) {
  if (!isUuid(id)) throw notFound();
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!user) throw notFound();
}

// ---------- Profile ----------

export async function getPublicProfile(id, viewerId) {
  if (!isUuid(id)) throw notFound();

  const [user, likesReceived] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      // never contains the email (docs/API.md, UserProfile)
      select: {
        id: true,
        firstName: true,
        lastName: true,
        bio: true,
        avatarUrl: true,
        coverUrl: true,
        createdAt: true,
        badges: {
          orderBy: { awardedAt: 'desc' },
          select: {
            awardedAt: true,
            badge: { select: { id: true, name: true, icon: true, description: true } },
          },
        },
        _count: {
          select: { followers: true, following: true, recipes: { where: visibleRecipes } },
        },
        ...(viewerId && {
          followers: { where: { followerId: viewerId }, select: { followerId: true } },
        }),
      },
    }),
    prisma.like.count({ where: { recipe: { authorId: id, ...visibleRecipes } } }),
  ]);
  if (!user) throw notFound();

  const { badges, _count, followers, ...profile } = user;
  return {
    ...profile,
    stats: {
      recipes: _count.recipes,
      followers: _count.followers,
      following: _count.following,
      likesReceived,
    },
    badges: badges.map(({ awardedAt, badge }) => ({ ...badge, awardedAt })),
    ...(followers && { isFollowing: followers.length > 0 }),
  };
}

export async function updateMe(userId, data) {
  // only firstName / lastName / bio get here (zod strips everything else)
  await prisma.user.update({ where: { id: userId }, data, select: { id: true } });
  return getCurrentUser(userId);
}

export async function setDietPreferences(userId, categoryIds) {
  const ids = [...new Set(categoryIds)];
  await assertDietCategories(ids, 'categoryIds');

  // "Replaces the diet preferences completely" (docs/API.md)
  await prisma.$transaction([
    prisma.userDietPreference.deleteMany({ where: { userId } }),
    prisma.userDietPreference.createMany({
      data: ids.map((categoryId) => ({ userId, categoryId })),
    }),
  ]);
  const { dietPreferences } = await getCurrentUser(userId);
  return { dietPreferences };
}

// ---------- Avatar and cover image ----------

// kind = 'avatar' | 'cover' (constants from the routes, never user input)
const IMAGE_KINDS = {
  avatar: { column: 'avatarUrl', folder: 'avatars' },
  cover: { column: 'coverUrl', folder: 'covers' },
};

export async function updateImage(userId, kind, file) {
  if (!file) throw new AppError('No file uploaded (form field "image")', 400);
  const { column, folder } = IMAGE_KINDS[kind];

  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { [column]: true },
  });
  if (!current) throw new AppError('Authentication required', 401);

  const url = await saveImage(file.buffer, folder);
  try {
    await prisma.user.update({ where: { id: userId }, data: { [column]: url } });
  } catch (err) {
    await deleteImage(url); // DB failed: don't leave an orphan file
    throw err;
  }
  await deleteImage(current[column]); // remove the old file
  return { [column]: url };
}

export async function removeImage(userId, kind) {
  const { column } = IMAGE_KINDS[kind];
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { [column]: true },
  });
  if (!current) throw new AppError('Authentication required', 401);

  await prisma.user.update({ where: { id: userId }, data: { [column]: null } });
  await deleteImage(current[column]);
}

// ---------- Recipes of a user (profile tab) ----------

export async function listUserRecipes(authorId, viewerId, { status, ...query }) {
  await assertUserExists(authorId);
  const isOwn = authorId === viewerId;
  if (status === 'draft' && !isOwn) throw new AppError('You can only see your own drafts', 403);

  const where = {
    authorId,
    publishedAt: status === 'draft' ? null : { not: null },
    ...(!isOwn && { visibility: 'public' }), // private recipes only for your own id
  };
  // newest first: drafts by last change, published recipes by publish date
  const orderBy = [
    status === 'draft' ? { updatedAt: 'desc' } : { publishedAt: 'desc' },
    { id: 'asc' },
  ];

  const [total, recipes] = await Promise.all([
    prisma.recipe.count({ where }),
    prisma.recipe.findMany({
      where,
      orderBy,
      ...pageArgs(query),
      select: recipeCardSelect(viewerId),
    }),
  ]);
  return { items: recipes.map(toRecipeCard), total, page: query.page, limit: query.limit };
}

// ---------- Follows ----------

export async function follow(followerId, followingId) {
  if (followerId === followingId) throw new AppError('You cannot follow yourself', 400);
  await assertUserExists(followingId);
  // following twice is no error (docs/API.md)
  await prisma.follow.createMany({ data: [{ followerId, followingId }], skipDuplicates: true });
}

export async function unfollow(followerId, followingId) {
  await assertUserExists(followingId);
  await prisma.follow.deleteMany({ where: { followerId, followingId } }); // 0 rows is fine
}

// direction 'followers': who follows :id. direction 'following': whom :id follows.
export async function listFollows(userId, direction, viewerId, query) {
  await assertUserExists(userId);
  const [where, other] =
    direction === 'followers'
      ? [{ followingId: userId }, 'follower']
      : [{ followerId: userId }, 'following'];

  const [total, rows] = await Promise.all([
    prisma.follow.count({ where }),
    prisma.follow.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { [`${other}Id`]: 'asc' }], // newest first
      ...pageArgs(query),
      select: { [other]: { select: userSummarySelect(viewerId) } },
    }),
  ]);
  return {
    items: rows.map((row) => toUserSummary(row[other])),
    total,
    page: query.page,
    limit: query.limit,
  };
}

// ---------- Activity ----------

// Newest likes, comments and follows on your recipes and profile, merged from three tables.
// For page N the newest N * limit rows of each table are enough to build that page.
// Your own likes and comments on your own recipes are left out.
export async function listActivity(userId, { page, limit }) {
  const take = page * limit;
  const likeWhere = { recipe: { authorId: userId }, userId: { not: userId } };
  const commentWhere = { recipe: { authorId: userId }, authorId: { not: userId } };
  const followWhere = { followingId: userId };
  const recipe = { select: { id: true, title: true } };
  const user = { select: userSummarySelect() };

  const [likes, comments, follows, likeCount, commentCount, followCount] = await Promise.all([
    prisma.like.findMany({
      where: likeWhere,
      orderBy: { createdAt: 'desc' },
      take,
      select: { createdAt: true, user, recipe },
    }),
    prisma.comment.findMany({
      where: commentWhere,
      orderBy: { createdAt: 'desc' },
      take,
      select: { id: true, body: true, createdAt: true, author: user, recipe },
    }),
    prisma.follow.findMany({
      where: followWhere,
      orderBy: { createdAt: 'desc' },
      take,
      select: { createdAt: true, follower: user },
    }),
    prisma.like.count({ where: likeWhere }),
    prisma.comment.count({ where: commentWhere }),
    prisma.follow.count({ where: followWhere }),
  ]);

  const items = [
    ...likes.map((l) => ({ type: 'like', user: l.user, recipe: l.recipe, createdAt: l.createdAt })),
    ...comments.map((c) => ({
      type: 'comment',
      user: c.author,
      recipe: c.recipe,
      comment: { id: c.id, body: c.body },
      createdAt: c.createdAt,
    })),
    ...follows.map((f) => ({ type: 'follow', user: f.follower, createdAt: f.createdAt })),
  ]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice((page - 1) * limit, take);

  return { items, total: likeCount + commentCount + followCount, page, limit };
}
