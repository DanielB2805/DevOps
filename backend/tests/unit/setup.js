import { afterAll, beforeEach, vi } from 'vitest';
import { prisma } from '../../src/config/prisma.js';
import { resetDb } from './helpers.js';

// Safety net: the tests wipe all tables, so never let them run against the dev database
const dbName = new URL(process.env.DATABASE_URL ?? 'postgresql://x/x').pathname;
if (!dbName.toLowerCase().includes('test')) {
  throw new Error(
    `Refusing to run tests: database "${dbName}" has no "test" in its name. Check .env.test`,
  );
}

// Rate limiting is tested in rateLimit*.test.js only. Everywhere else it would just get in the way.
vi.mock('../../src/middleware/rateLimiters.js', () => {
  const pass = (req, res, next) => next();
  return {
    loginLimiter: pass,
    registerLimiter: pass,
    forgotPasswordLimiter: pass,
    apiLimiter: pass,
    uploadLimiter: pass,
    createRecipeLimiter: pass,
  };
});

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());
