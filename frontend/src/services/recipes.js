import mockRecipes from '../mocks/mockRecipes.json';

// Small fetch helper until the shared API client (B-05) exists; then only this file changes.
// Set VITE_USE_MOCKS=true in frontend/.env to work without the backend.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';

async function request(path) {
  const response = await fetch(`${API_URL}${path}`, { credentials: 'include' });
  if (!response.ok) {
    const error = new Error(`Request failed: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

// GET /recipes -> { items, total, page, limit } (docs/API.md)
export async function getRecipes({ page = 1, limit = 12 } = {}) {
  if (USE_MOCKS) {
    const items = mockRecipes.slice((page - 1) * limit, page * limit);
    return { items, total: mockRecipes.length, page, limit };
  }
  return request(`/recipes?page=${page}&limit=${limit}`);
}
