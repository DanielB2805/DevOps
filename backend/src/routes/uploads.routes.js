import { Router } from 'express';
import requireAuth from '../middleware/requireAuth.js';
import { uploadImage } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimiters.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/uploads.controller.js';

const router = Router();

// Only jpg, png and webp, max 5 MB (docs/API.md, C-14)
router.post(
  '/recipe-image',
  requireAuth,
  uploadLimiter,
  uploadImage('image', 5),
  asyncHandler(ctrl.uploadRecipeImage),
);

export default router;
