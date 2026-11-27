import api from './api';

// GET /users/:id -> UserProfile with stats { recipes, followers, following, likesReceived }
// and badges (backend users.service.js). Unknown ids reject with error.status 404.
export async function getUserProfile(id) {
  try {
    const response = await api.get(`/users/${encodeURIComponent(id)}`);
    return response.data;
  } catch (error) {
    error.status = error.response?.status;
    throw error;
  }
}

// GET /users/me/liked -> { items, total, page, limit }, newest like first. Needs a login.
export async function getLikedRecipes({ page = 1, limit = 12 } = {}) {
  const response = await api.get('/users/me/liked', { params: { page, limit } });
  return response.data;
}

// GET /users/:id/recipes -> { items, total, page, limit }, newest first.
// status 'published' (default) or 'draft' (own id only). Private recipes only for your own id.
export async function getUserRecipes(id, { page = 1, limit = 12, status = 'published' } = {}) {
  const response = await api.get(`/users/${encodeURIComponent(id)}/recipes`, {
    params: { page, limit, status },
  });
  return response.data;
}

// Loads every page of a paginated list (the API allows at most 50 per page)
async function getAllPages(getPage) {
  const limit = 50;
  const first = await getPage({ page: 1, limit });
  const pageCount = Math.ceil(first.total / limit);
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) => getPage({ page: i + 2, limit })),
  );
  return [first, ...rest].flatMap((result) => result.items);
}

export function getAllLikedRecipes() {
  return getAllPages(getLikedRecipes);
}

export function getAllUserRecipes(id) {
  return getAllPages((params) => getUserRecipes(id, params));
}
