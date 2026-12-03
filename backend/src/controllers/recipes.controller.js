import * as recipesService from '../services/recipes.service.js';

export async function list(req, res) {
  const result = await recipesService.listRecipes(req.validated.query, req.user?.id);
  res.json(result);
}

export async function getById(req, res) {
  const recipe = await recipesService.getRecipe(req.params.id, req.user?.id);
  res.json(recipe);
}

export async function create(req, res) {
  const recipe = await recipesService.createRecipe(req.user.id, req.body);
  res.status(201).json(recipe);
}

export async function update(req, res) {
  const recipe = await recipesService.updateRecipe(req.params.id, req.user.id, req.body);
  res.json(recipe);
}

export async function remove(req, res) {
  await recipesService.deleteRecipe(req.params.id, req.user.id);
  res.status(204).end();
}
