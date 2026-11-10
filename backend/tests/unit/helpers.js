import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../../src/config/prisma.js';

export const PASSWORD = 'password123';
const PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4); // low cost = fast tests

export async function resetDb() {
  // CASCADE also empties every table that points to these (likes, follows, refresh_tokens, ...)
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "users", "recipes", "categories", "badges" RESTART IDENTITY CASCADE',
  );
}

let counter = 0;

// Creates a user directly in the DB (fast, and independent of the /api/auth endpoints)
export function createUser(overrides = {}) {
  counter += 1;
  return prisma.user.create({
    data: {
      firstName: 'Test',
      lastName: `User${counter}`,
      email: `user${counter}@test.com`,
      passwordHash: PASSWORD_HASH,
      ...overrides,
    },
  });
}

export const tokenFor = (user, options = {}) =>
  jwt.sign({ sub: user.id }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m', ...options });

// Usage: request(app).get('/api/auth/me').set(bearer(user))
export const bearer = (user) => ({ Authorization: `Bearer ${tokenFor(user)}` });

// By default a public, published recipe. Pass { visibility: 'private' } or { publishedAt: null } to change.
export function createRecipe(author, overrides = {}) {
  return prisma.recipe.create({
    data: { authorId: author.id, title: 'Test recipe', publishedAt: new Date(), ...overrides },
  });
}

export const UNKNOWN_UUID = '00000000-0000-4000-8000-000000000000';
