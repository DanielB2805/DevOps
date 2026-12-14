import jwt from 'jsonwebtoken';
import { AppError } from './error.js';

export default function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication required', 401));
  }
  try {
    // Only accept the algorithm we sign with (auth.service.js), never one the token picks itself
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
    req.user = { id: payload.sub };
    next();
  } catch {
    next(new AppError('Invalid or expired token', 401));
  }
}
