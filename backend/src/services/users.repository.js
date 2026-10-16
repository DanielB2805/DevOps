import { randomUUID } from 'node:crypto';

const users = new Map();          // id -> user
const refreshTokens = new Map();  // jti -> userId

export async function findByEmail(email) {
    return [...users.values()].find((u) => u.email === email) || null;
}
export async function findByUsername(username) {
    return [...users.values()].find((u) => u.username === username) || null;
}
export async function findById(id) {
    return users.get(id) || null;
}
export async function create({ email, username, passwordHash }) {
    const user = { id: randomUUID(), email, username, passwordHash };
    users.set(user.id, user);
    return user;
}

export async function saveRefreshToken(jti, userId) { refreshTokens.set(jti, userId); }
export async function hasRefreshToken(jti) { return refreshTokens.has(jti); }
export async function deleteRefreshToken(jti) { refreshTokens.delete(jti); }