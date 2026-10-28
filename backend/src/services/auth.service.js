import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.js';

const ACCESS_TTL = '15m';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
// Wrong email should take as long as a wrong password (prevents user enumeration by timing)
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

const toPublic = ({ passwordHash, ...safe }) => safe; // never expose the hash
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const signAccess = (userId) =>
    jwt.sign({ sub: userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TTL });

export async function register({ firstName, lastName, email, password }) {
    const passwordHash = await bcrypt.hash(password, 10);
    try {
        const user = await prisma.user.create({
            data: { firstName, lastName, email, passwordHash },
        });
        return toPublic(user);
    } catch (err) {
        if (err.code === 'P2002') throw new AppError('Email already in use', 409); // unique constraint
        throw err;
    }
}

export async function login({ email, password }) {
    const user = await prisma.user.findUnique({ where: { email } });
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) throw new AppError('Invalid email or password', 401);

    // Refresh token = random string. Only its hash goes into the DB.
    const refreshToken = randomBytes(48).toString('hex');
    await prisma.refreshToken.create({
        data: {
            userId: user.id,
            tokenHash: hashToken(refreshToken),
            expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        },
    });

    return { accessToken: signAccess(user.id), refreshToken, user: toPublic(user) };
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

export async function getMe(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('Authentication required', 401); // account was deleted
    return toPublic(user);
}