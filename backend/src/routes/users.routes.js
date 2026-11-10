import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import requireAuth from '../middleware/requireAuth.js';
import { uploadImage } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/users.controller.js';
import * as likesCtrl from '../controllers/likes.controller.js';

const router = Router();

const profileParams = z.object({
  params: z.object({ id: z.string().uuid() }),
});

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

const likedQuery = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  }),
});

// "/me" routes first, so they can never be mistaken for "/:id"
router.put('/me', requireAuth, validate(updateMeSchema), asyncHandler(ctrl.updateMe));
router.post('/me/avatar', requireAuth, uploadImage('avatar', 2), asyncHandler(ctrl.uploadAvatar));
router.get('/:id', validate(profileParams), asyncHandler(ctrl.getProfile));
router.get('/me/liked', requireAuth, validate(likedQuery), asyncHandler(likesCtrl.listLiked));

export default router;
