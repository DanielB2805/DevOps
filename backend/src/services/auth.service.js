import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { AppError } from '../middleware/error.js';
import * as users from './users.repository.js';

const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';
// Used so a wrong email takes as long as a wrong password (prevents user enumeration by timing)
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

const toPublic = ({ passwordHash, ...safe }) => safe; // never expose the hash

const signAccess = (userId) =>
    jwt.sign({ sub: userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TTL });

async function issueTokens(user) {
    const jti = randomUUID();
    const refreshToken = jwt.sign({ sub: user.id, jti }, process.env.JWT_REFRESH_SECRET, {
        expiresIn: REFRESH_TTL,
    });
    await users.saveRefreshToken(jti, user.id);
    return { accessToken: signAccess(user.id), refreshToken, user: toPublic(user) };
}

export async function register({ email, username, password }) {
    if (await users.findByEmail(email)) throw new AppError('Email already in use', 409);
    if (await users.findByUsername(username)) throw new AppError('Username already in use', 409);

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await users.create({ email, username, passwordHash });
    return toPublic(user);
}

export async function login({ email, password }) {
    const user = await users.findByEmail(email);
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) throw new AppError('Invalid email or password', 401); // same message for both
    return issueTokens(user);
}

export async function refresh(token) {
    if (!token) throw new AppError('Invalid refresh token', 401);
    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
        throw new AppError('Invalid refresh token', 401);
    }
    if (!(await users.hasRefreshToken(payload.jti))) {
        throw new AppError('Invalid refresh token', 401); // e.g. after logout
    }
    return { accessToken: signAccess(payload.sub) };
}

export async function logout(token) {
    try {
        const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        await users.deleteRefreshToken(payload.jti);
    } catch {
        // token missing or invalid: nothing to invalidate
    }
}

export async function getMe(userId) {
    const user = await users.findById(userId);
    if (!user) throw new AppError('User not found', 404);
    return toPublic(user);
}