const jwt = require('jsonwebtoken');

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret && process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET must be defined in production.');
    }
    return secret || 'dev_cinema_jwt_secret_change_me';
}

function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;

    if (!token) {
        return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    try {
        req.user = jwt.verify(token, getJwtSecret());
        return next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
    }
}

function adminMiddleware(req, res, next) {
    if (req.user && req.user.role === 'admin') {
        return next();
    }
    return res.status(403).json({ error: 'Admin privileges required.' });
}

module.exports = {
    getJwtSecret,
    authMiddleware,
    adminMiddleware
};
