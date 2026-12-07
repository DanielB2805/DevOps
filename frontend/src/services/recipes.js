import api from './api';
import mockRecipes from '../mocks/mockRecipes.json';

// Set VITE_USE_MOCKS=true in frontend/.env to work without the backend.
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';

// GET /recipes -> { items, total, page, limit } (docs/API.md).
// `filters`: search, category, difficulty, maxTime, author, sort (C-20). Mocks ignore them.
export async function getRecipes({ page = 1, limit = 12, ...filters } = {}) {
  if (USE_MOCKS) {
    const items = mockRecipes.slice((page - 1) * limit, page * limit);
    return { items, total: mockRecipes.length, page, limit };
  }
  const response = await api.get('/recipes', { params: { page, limit, ...filters } });
  return response.data;
}

// All published recipes, loaded page by page (the API allows at most 50 per page).
// Fine for now; with many recipes the "all recipes" page should paginate instead (C-22).
export async function getAllRecipes(filters = {}) {
  const limit = 50;
  const first = await getRecipes({ page: 1, limit, ...filters });
  const pageCount = Math.ceil(first.total / limit);
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) => getRecipes({ page: i + 2, limit, ...filters })),
  );
  return [first, ...rest].flatMap((result) => result.items);
}

// GET /recipes/:id -> RecipeDetail (docs/API.md). Unknown ids reject with error.status 404.
export async function getRecipe(id) {
  if (USE_MOCKS) {
    const recipe = mockRecipes.find((r) => r.id === id);
    if (!recipe) throw Object.assign(new Error('Recipe not found'), { status: 404 });
    return recipe;
  }
  try {
    const response = await api.get(`/recipes/${encodeURIComponent(id)}`);
    return response.data;
  } catch (error) {
    error.status = error.response?.status;
    throw error;
  }
}

// POST /recipes -> RecipeDetail (201). Validation errors come back as 400 with error.details.
export async function createRecipe(body) {
  const response = await api.post('/recipes', body);
  return response.data;
}

// PUT /recipes/:id -> RecipeDetail (200). Only the author; replaces the whole recipe.
export async function updateRecipe(id, body) {
  const response = await api.put(`/recipes/${encodeURIComponent(id)}`, body);
  return response.data;
}

// DELETE /recipes/:id -> 204. Only the author; errors reject with error.status (403, 404).
export async function deleteRecipe(id) {
  try {
    await api.delete(`/recipes/${encodeURIComponent(id)}`);
  } catch (error) {
    error.status = error.response?.status;
    throw error;
  }
}
