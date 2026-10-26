import * as recipesService from '../services/recipes.service.js';

export async function list(req, res) {
    const result = await recipesService.listRecipes(req.validated.query, req.user?.id);
    res.json(result);
}
