import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import requireAuth from '../middleware/requireAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/likes.controller.js';

const router = Router();

const recipeIdParams = z.object({
  params: z.object({ id: z.string().uuid() }),
});

// Mounted at /recipes in routes/index.js -> POST/DELETE /recipes/:id/like
router.post('/:id/like', requireAuth, validate(recipeIdParams), asyncHandler(ctrl.like));
router.delete('/:id/like', requireAuth, validate(recipeIdParams), asyncHandler(ctrl.unlike));

export default router;
