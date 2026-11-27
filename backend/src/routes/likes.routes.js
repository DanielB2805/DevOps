import { Router } from 'express';
import requireAuth from '../middleware/requireAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/likes.controller.js';

const router = Router();

// Mounted at /recipes in routes/index.js -> POST/DELETE /recipes/:id/like
// A malformed :id is answered with 404 in the service (docs/API.md: "Error: 404")
router.post('/:id/like', requireAuth, asyncHandler(ctrl.like));
router.delete('/:id/like', requireAuth, asyncHandler(ctrl.unlike));

export default router;
