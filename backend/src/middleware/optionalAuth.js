import requireAuth from './requireAuth.js';

// For endpoints that work without a login but return extra fields (e.g. isLiked) with one.
// No token: continue as a guest. A token that is sent but invalid still returns 401,
// so the API client can refresh it instead of silently showing guest data.
export default function optionalAuth(req, res, next) {
    if (!req.headers.authorization) return next();
    requireAuth(req, res, next);
}
