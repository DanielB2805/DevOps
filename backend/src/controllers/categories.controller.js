import * as categoriesService from '../services/categories.service.js';

export async function list(req, res) {
  const items = await categoriesService.listCategories(req.validated.query);
  res.json({ items });
}
