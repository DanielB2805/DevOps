import api from './api';

// GET /categories -> { items: [{ id, name, slug, type }] }, sorted by type and name
export async function getCategories() {
  const response = await api.get('/categories');
  return response.data.items;
}
