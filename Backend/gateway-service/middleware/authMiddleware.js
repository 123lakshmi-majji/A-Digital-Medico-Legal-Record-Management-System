const { verifyAccessToken } = require('../services/tokenService');
const logger = require('../utils/logger');

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('JWT missing from protected request', { path: req.originalUrl, ip: req.ip });
    return res.status(401).json({ message: 'Authentication token is required.', code: 'token_missing' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    logger.warn('JWT verification failed', { path: req.originalUrl, ip: req.ip, reason: err.name });
    return res.status(401).json({
      message: err.name === 'TokenExpiredError' ? 'Your session expired. Please sign in again.' : 'Invalid authentication token.',
      code: err.name === 'TokenExpiredError' ? 'token_expired' : 'token_invalid'
    });
  }
};
