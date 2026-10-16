import * as authService from '../services/auth.service.js';

const REFRESH_COOKIE = 'refreshToken';
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/auth', // cookie is only sent to /auth/* routes
};

export async function register(req, res) {
    const user = await authService.register(req.body);
    res.status(201).json({ user });
}

export async function login(req, res) {
    const { accessToken, refreshToken, user } = await authService.login(req.body);
    res.cookie(REFRESH_COOKIE, refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ accessToken, user });
}

export async function refresh(req, res) {
    const { accessToken } = await authService.refresh(req.cookies[REFRESH_COOKIE]);
    res.json({ accessToken });
}

export async function logout(req, res) {
    await authService.logout(req.cookies[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, cookieOptions);
    res.status(204).end();
}

export async function me(req, res) {
    const user = await authService.getMe(req.user.id);
    res.json({ user });
}