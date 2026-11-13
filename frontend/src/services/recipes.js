import api from './api';
import mockRecipes from '../mocks/mockRecipes.json';

// Set VITE_USE_MOCKS=true in frontend/.env to work without the backend.
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';

// GET /recipes -> { items, total, page, limit } (docs/API.md)
export async function getRecipes({ page = 1, limit = 12 } = {}) {
  if (USE_MOCKS) {
    const items = mockRecipes.slice((page - 1) * limit, page * limit);
    return { items, total: mockRecipes.length, page, limit };
  }
  const response = await api.get('/recipes', { params: { page, limit } });
  return response.data;
}
