import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-in-production';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload.userId) {
      return res.status(401).json({
        message:
          'This session used the previous sign-in method (phone). Please sign out and sign in again with email and password.',
      });
    }
    req.userId = payload.userId;
    req.userEmail = payload.email;
    req.userRole = payload.role;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

/** Host or admin (e.g. create event). */
export function requireHostOrAdmin(req, res, next) {
  if (req.userRole !== 'host' && req.userRole !== 'admin') {
    return res.status(403).json({ message: 'Host or admin access required' });
  }
  next();
}

export { JWT_SECRET };
