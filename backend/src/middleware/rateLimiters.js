import rateLimit from 'express-rate-limit';
import { AppError } from './error.js';

const MINUTE = 60 * 1000;

// Every limiter answers with 429 in the standard error format (docs/API.md, Errors)
const limiter = ({ message, ...options }) =>
  rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => next(new AppError(message, 429)),
    ...options,
  });

// ---------- Per IP: login, register, forgot password (A-09) ----------

const authAttempts = {
  windowMs: 15 * MINUTE,
  limit: 5,
  message: 'Too many attempts, please try again in 15 minutes',
};

// Only failed logins count, so the 6th WRONG login gets 429
export const loginLimiter = limiter({ ...authAttempts, skipSuccessfulRequests: true });
export const registerLimiter = limiter(authAttempts);
export const forgotPasswordLimiter = limiter(authAttempts);

// ---------- Per IP: every /api request ----------

// Against scripts hammering the API. Generous, because a school or office network
// can put many real visitors behind one IP.
export const apiLimiter = limiter({
  windowMs: MINUTE,
  limit: 200,
  message: 'Too many requests, please slow down',
});

// ---------- Per user: things that fill the disk or the database ----------

// Runs after requireAuth, so it counts per account: switching IPs doesn't help,
// and many users behind one IP don't block each other.
const perUser = { keyGenerator: (req) => req.user.id };

// Avatar, cover and recipe images together (one counter for all three routes)
export const uploadLimiter = limiter({
  ...perUser,
  windowMs: 60 * MINUTE,
  limit: 30,
  message: 'Too many uploads, please try again later',
});

export const createRecipeLimiter = limiter({
  ...perUser,
  windowMs: 60 * MINUTE,
  limit: 30,
  message: 'Too many new recipes, please try again later',
});
