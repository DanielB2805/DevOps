import * as likesService from '../services/likes.service.js';

export async function like(req, res) {
  res.json(await likesService.likeRecipe(req.user.id, req.params.id));
}

export async function unlike(req, res) {
  res.json(await likesService.unlikeRecipe(req.user.id, req.params.id));
}

export async function listLiked(req, res) {
  res.json(await likesService.listLikedRecipes(req.user.id, req.validated.query));
}
