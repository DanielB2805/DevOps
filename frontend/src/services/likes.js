import api from './api';

// POST /recipes/:id/like -> { isLiked, likeCount } (backend likes.service.js)
export async function likeRecipe(id) {
  const response = await api.post(`/recipes/${encodeURIComponent(id)}/like`);
  return response.data;
}

// DELETE /recipes/:id/like -> { isLiked, likeCount }
export async function unlikeRecipe(id) {
  const response = await api.delete(`/recipes/${encodeURIComponent(id)}/like`);
  return response.data;
}
