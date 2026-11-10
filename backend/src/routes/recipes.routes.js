import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import optionalAuth from '../middleware/optionalAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/recipes.controller.js';

const router = Router();

// Pagination defaults and limits from docs/API.md
const listSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  }),
});

router.get('/', optionalAuth, validate(listSchema), asyncHandler(ctrl.list));
router.get('/:id', optionalAuth, asyncHandler(ctrl.getById));

export default router;
