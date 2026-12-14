import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import requireAuth from '../middleware/requireAuth.js';
import optionalAuth from '../middleware/optionalAuth.js';
import { uploadImage } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimiters.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { pageQuery } from '../utils/pagination.js';
import * as ctrl from '../controllers/users.controller.js';
import * as likesCtrl from '../controllers/likes.controller.js';

const router = Router();

const updateMeSchema = z.object({
  body: z
    .object({
      firstName: z.string().trim().min(1).max(100).optional(),
      lastName: z.string().trim().min(1).max(100).optional(),
      // empty string or null clears the bio
      bio: z
        .string()
        .trim()
        .max(500)
        .transform((v) => (v === '' ? null : v))
        .nullable()
        .optional(),
    })
    .refine((b) => Object.keys(b).length > 0, { message: 'At least one field is required' }),
});

const dietPreferencesSchema = z.object({
  body: z.object({ categoryIds: z.array(z.number().int().positive()) }),
});

const pageSchema = z.object({ query: z.object(pageQuery) });

const userRecipesSchema = z.object({
  query: z.object({ ...pageQuery, status: z.enum(['published', 'draft']).default('published') }),
});

// Unknown or malformed :id -> 404 in the service (docs/API.md)

// "/me" routes first, so they can never be mistaken for "/:id"
router.put('/me', requireAuth, validate(updateMeSchema), asyncHandler(ctrl.updateMe));
router.put(
  '/me/diet-preferences',
  requireAuth,
  validate(dietPreferencesSchema),
  asyncHandler(ctrl.setDietPreferences),
);
// multipart/form-data with field "image": max 2 MB (avatar) / 5 MB (cover)
router.post(
  '/me/avatar',
  requireAuth,
  uploadLimiter,
  uploadImage('image', 2),
  asyncHandler(ctrl.uploadImage('avatar')),
);
router.post(
  '/me/cover',
  requireAuth,
  uploadLimiter,
  uploadImage('image', 5),
  asyncHandler(ctrl.uploadImage('cover')),
);
router.delete('/me/avatar', requireAuth, asyncHandler(ctrl.deleteImage('avatar')));
router.delete('/me/cover', requireAuth, asyncHandler(ctrl.deleteImage('cover')));
router.get('/me/liked', requireAuth, validate(pageSchema), asyncHandler(likesCtrl.listLiked));
router.get('/me/activity', requireAuth, validate(pageSchema), asyncHandler(ctrl.listActivity));

router.get('/:id', optionalAuth, asyncHandler(ctrl.getProfile));
router.get(
  '/:id/recipes',
  optionalAuth,
  validate(userRecipesSchema),
  asyncHandler(ctrl.listRecipes),
);
router.get(
  '/:id/followers',
  optionalAuth,
  validate(pageSchema),
  asyncHandler(ctrl.listFollows('followers')),
);
router.get(
  '/:id/following',
  optionalAuth,
  validate(pageSchema),
  asyncHandler(ctrl.listFollows('following')),
);
router.post('/:id/follow', requireAuth, asyncHandler(ctrl.follow));
router.delete('/:id/follow', requireAuth, asyncHandler(ctrl.unfollow));
router.get(
  '/:id/collections',
  optionalAuth,
  validate(pageSchema),
  asyncHandler(ctrl.listCollections),
);

export default router;
