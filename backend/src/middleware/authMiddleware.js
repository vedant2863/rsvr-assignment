import { SessionService } from '../services/sessionService.js';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      code: 'MISSING_TOKEN',
      message: 'Authorization header with Bearer token is required.'
    });
  }

  const token = authHeader.slice(7).trim();
  const validation = await SessionService.validateSession(token);

  if (!validation.valid) {
    if (validation.reason === 'SESSION_REVOKED_OR_EXPIRED') {
      return res.status(401).json({
        error: 'SESSION_TERMINATED',
        code: 'DEVICE_SUPERSEDED',
        message: 'Access denied: You have been logged out because your account was logged into from another device. Only one active device is allowed at a time.'
      });
    }

    return res.status(401).json({
      error: 'UNAUTHORIZED',
      code: validation.reason,
      message: 'Invalid or expired session. Please log in again.'
    });
  }

  req.user = validation.user;
  req.session = validation.session;
  next();
}
