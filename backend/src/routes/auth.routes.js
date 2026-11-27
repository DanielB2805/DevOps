import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import requireAuth from '../middleware/requireAuth.js';
import {
  forgotPasswordLimiter,
  loginLimiter,
  registerLimiter,
} from '../middleware/rateLimiters.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/auth.controller.js';

const router = Router();

const email = z.string().trim().toLowerCase().email().max(255);

// Field rules from docs/API.md (POST /auth/register)
const registerSchema = z.object({
  body: z.object({
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    email,
    password: z.string().min(8),
    dietPreferenceIds: z.array(z.number().int().positive()).default([]),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1),
  }),
});

const forgotPasswordSchema = z.object({ body: z.object({ email }) });

const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1),
    password: z.string().min(8),
  }),
});

router.post('/register', registerLimiter, validate(registerSchema), asyncHandler(ctrl.register));
router.post('/login', loginLimiter, validate(loginSchema), asyncHandler(ctrl.login));
router.post('/refresh', asyncHandler(ctrl.refresh));
// Works without an access token on purpose: after 15 minutes the token has expired,
// and logging out must still revoke the refresh cookie.
router.post('/logout', asyncHandler(ctrl.logout));
router.get('/me', requireAuth, asyncHandler(ctrl.me));
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(ctrl.forgotPassword),
);
router.post('/reset-password', validate(resetPasswordSchema), asyncHandler(ctrl.resetPassword));

export default router;
