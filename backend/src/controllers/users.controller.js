import * as usersService from '../services/users.service.js';
import { listUserCollections } from '../services/collections.service.js';

// Response shapes follow docs/API.md (Users): objects are returned directly, not wrapped.

export async function getProfile(req, res) {
  res.json(await usersService.getPublicProfile(req.params.id, req.user?.id));
}

export async function updateMe(req, res) {
  res.json(await usersService.updateMe(req.user.id, req.body));
}

export async function setDietPreferences(req, res) {
  res.json(await usersService.setDietPreferences(req.user.id, req.body.categoryIds));
}

// kind = 'avatar' | 'cover'
export const uploadImage = (kind) => async (req, res) => {
  res.json(await usersService.updateImage(req.user.id, kind, req.file));
};

export const deleteImage = (kind) => async (req, res) => {
  await usersService.removeImage(req.user.id, kind);
  res.status(204).end();
};

export async function listRecipes(req, res) {
  res.json(await usersService.listUserRecipes(req.params.id, req.user?.id, req.validated.query));
}

export const listFollows = (direction) => async (req, res) => {
  res.json(
    await usersService.listFollows(req.params.id, direction, req.user?.id, req.validated.query),
  );
};

export async function follow(req, res) {
  await usersService.follow(req.user.id, req.params.id);
  res.status(204).end();
}

export async function unfollow(req, res) {
  await usersService.unfollow(req.user.id, req.params.id);
  res.status(204).end();
}

export async function listCollections(req, res) {
  res.json(await listUserCollections(req.params.id, req.user?.id, req.validated.query));
}

export async function listActivity(req, res) {
  res.json(await usersService.listActivity(req.user.id, req.validated.query));
}
