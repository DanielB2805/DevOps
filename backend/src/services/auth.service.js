import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.js';
import { sendPasswordResetEmail } from './mail.service.js';
import { assertDietCategories, getCurrentUser } from './users.service.js';

const ACCESS_TTL = '15m';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour
// Wrong email should take as long as a wrong password (prevents user enumeration by timing)
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const signAccess = (userId) =>
  jwt.sign({ sub: userId }, process.env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256', // requireAuth only accepts this one
    expiresIn: ACCESS_TTL,
  });

// Access token + refresh token. Only the hash of the refresh token goes into the DB.
async function createSession(userId) {
  const refreshToken = randomBytes(48).toString('hex');
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });
  return { accessToken: signAccess(userId), refreshToken, user: await getCurrentUser(userId) };
}

// Registering logs the user in directly (docs/API.md, POST /auth/register)
export async function register({ firstName, lastName, email, password, dietPreferenceIds }) {
  const dietIds = [...new Set(dietPreferenceIds)];
  await assertDietCategories(dietIds, 'dietPreferenceIds');

  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email,
        passwordHash,
        dietPreferences: { create: dietIds.map((categoryId) => ({ categoryId })) },
      },
      select: { id: true },
    });
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('Email already in use', 409); // unique constraint
    throw err;
  }
  return createSession(user.id);
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new AppError('Invalid email or password', 401);
  return createSession(user.id);
}

export async function refresh(token) {
  if (!token) throw new AppError('Invalid refresh token', 401);
  const stored = await prisma.refreshToken.findFirst({
    where: { tokenHash: hashToken(token), revokedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!stored) throw new AppError('Invalid refresh token', 401); // unknown, expired or logged out
  return { accessToken: signAccess(stored.userId) };
}

export async function logout(token) {
  if (!token) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export const getMe = getCurrentUser;

// Always ends without an error, whether the email exists or not, so nobody can find out
// which emails are registered (docs/API.md, POST /auth/forgot-password)
export async function forgotPassword(email) {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return;

  const token = randomBytes(32).toString('hex');
  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    },
  });
  const link = `${process.env.CLIENT_ORIGIN}/reset-password?token=${token}`;
  await sendPasswordResetEmail(email, link);
}

export async function resetPassword({ token, password }) {
  const reset = await prisma.passwordReset.findFirst({
    where: { tokenHash: hashToken(token), usedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, userId: true },
  });
  if (!reset) throw new AppError('Reset link is invalid or has expired', 400);

  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date();
  await prisma.$transaction([
    prisma.user.update({ where: { id: reset.userId }, data: { passwordHash } }),
    // the link only works once (used_at)
    prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: now } }),
    // log out every device, in case someone else had access to the account
    prisma.refreshToken.updateMany({
      where: { userId: reset.userId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}
