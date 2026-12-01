import api from './api';

// POST /uploads/recipe-image (multipart, field "image") -> { url }
export async function uploadRecipeImage(file) {
  const body = new FormData();
  body.append('image', file);
  const response = await api.post('/uploads/recipe-image', body);
  return response.data.url;
}
