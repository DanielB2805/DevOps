import api from './api';

// GET /users/:id -> { user } with counts { recipes, followers, following, likesReceived }
// and badges (backend users.service.js). Unknown ids reject with error.status 404.
export async function getUserProfile(id) {
  try {
    const response = await api.get(`/users/${encodeURIComponent(id)}`);
    return response.data.user;
  } catch (error) {
    error.status = error.response?.status;
    throw error;
  }
}

// GET /users/me/liked -> { items, total, page, limit, totalPages }, newest like first. Needs a login.
export async function getLikedRecipes({ page = 1, limit = 12 } = {}) {
  const response = await api.get('/users/me/liked', { params: { page, limit } });
  return response.data;
}

// All liked recipes, loaded page by page (the API allows at most 50 per page)
export async function getAllLikedRecipes() {
  const limit = 50;
  const first = await getLikedRecipes({ page: 1, limit });
  const pageCount = Math.ceil(first.total / limit);
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) => getLikedRecipes({ page: i + 2, limit })),
  );
  return [first, ...rest].flatMap((result) => result.items);
}
