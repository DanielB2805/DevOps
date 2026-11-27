import * as authService from '../services/auth.service.js';

const REFRESH_COOKIE = 'refreshToken';
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict', // docs/API.md, Auth
  path: '/api/auth', // cookie is only sent to /auth/* routes
};

const setRefreshCookie = (res, token) =>
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });

// 201 { accessToken, user }: registering logs the user in directly
export async function register(req, res) {
  const { accessToken, refreshToken, user } = await authService.register(req.body);
  setRefreshCookie(res, refreshToken);
  res.status(201).json({ accessToken, user });
}

export async function login(req, res) {
  const { accessToken, refreshToken, user } = await authService.login(req.body);
  setRefreshCookie(res, refreshToken);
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

// 200 CurrentUser (not wrapped)
export async function me(req, res) {
  res.json(await authService.getMe(req.user.id));
}

// Always 202 with the same message, whether the email exists or not
export async function forgotPassword(req, res) {
  await authService.forgotPassword(req.body.email);
  res.status(202).json({ message: 'If this email is registered, a reset link has been sent.' });
}

export async function resetPassword(req, res) {
  await authService.resetPassword(req.body);
  res.status(204).end();
}
