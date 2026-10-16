import jwt from 'jsonwebtoken';
import { AppError } from './error.js';

export default function requireAuth(req, res, next) {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
        return next(new AppError('Authentication required', 401));
    }
    try {
        const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        req.user = { id: payload.sub };
        next();
    } catch {
        next(new AppError('Invalid or expired token', 401));
    }
}