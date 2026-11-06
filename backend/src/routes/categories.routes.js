import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/categories.controller.js';

const router = Router();

// Not paginated, the list is short (docs/API.md, GET /categories)
const listSchema = z.object({
  query: z.object({
    type: z.enum(['meal', 'diet', 'dish']).optional(),
  }),
});

router.get('/', validate(listSchema), asyncHandler(ctrl.list));

export default router;
