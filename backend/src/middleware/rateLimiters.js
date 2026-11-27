import rateLimit from 'express-rate-limit';
import { AppError } from './error.js';

const base = {
  windowMs: 15 * 60 * 1000,
  limit: 5, // on express-rate-limit v6 or older, use "max: 5"
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(new AppError('Too many attempts, please try again in 15 minutes', 429)),
};

// Only failed logins count, so the 6th WRONG login gets 429
export const loginLimiter = rateLimit({ ...base, skipSuccessfulRequests: true });
export const registerLimiter = rateLimit(base);
export const forgotPasswordLimiter = rateLimit(base);
