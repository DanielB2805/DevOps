import { AppError } from '../middleware/error.js';
import { saveImage } from '../services/storage.service.js';

// Upload first, then send the returned URL as coverUrl in POST/PUT /recipes (docs/API.md)
export async function uploadRecipeImage(req, res) {
  if (!req.file) throw new AppError('No file uploaded (form field "image")', 400);
  const url = await saveImage(req.file.buffer, 'recipes');
  res.status(201).json({ url });
}
