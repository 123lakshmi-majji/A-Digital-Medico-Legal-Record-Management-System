const logger = require('../utils/logger');
const multer = require('multer');

/**
 * Global error handler middleware
 * Must be registered last in app.js
 */
const errorHandler = (err, req, res, next) => {
  logger.error(`Error: ${err.message}`, {
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip
  });

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      message: 'File size exceeds 10MB limit',
      error: 'LIMIT_FILE_SIZE'
    });
  }

  if (err.code === 'LIMIT_PART_COUNT') {
    return res.status(400).json({
      message: 'Too many parts in form data',
      error: 'LIMIT_PART_COUNT'
    });
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      message: 'File upload error',
      error: err.code
    });
  }

  // Custom multer file filter errors
  if (err.message && err.message.includes('Only images and PDFs')) {
    return res.status(400).json({
      message: err.message,
      error: 'INVALID_FILE_TYPE'
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      message: 'Invalid token',
      error: 'INVALID_TOKEN'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      message: 'Token expired',
      error: 'TOKEN_EXPIRED'
    });
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: err.errors
    });
  }

  // Axios/Network errors
  if (err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') {
    return res.status(503).json({
      message: 'Service temporarily unavailable',
      error: 'SERVICE_UNAVAILABLE'
    });
  }

  // Default error response
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};

module.exports = { errorHandler };
