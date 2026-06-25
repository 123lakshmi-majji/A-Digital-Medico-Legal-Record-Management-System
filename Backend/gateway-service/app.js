const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const clinicRoutes = require('./routes/clinicRoutes');
const { errorHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');

const app = express();

const djangoAuthProxy = createProxyMiddleware({
  target: process.env.DJANGO_SERVICE_URL || 'http://localhost:8000',
  changeOrigin: true,
  pathRewrite: { '^/api': '/api' },
  onError: (err, req, res) => {
    logger.error('Django auth proxy failed', {
      message: err.message,
      path: req.originalUrl,
      method: req.method
    });
    if (!res.headersSent) {
      res.status(503).json({
        success: false,
        message: 'Authentication service is unavailable. Please try again shortly.'
      });
    }
  }
});

// Middleware
app.use(helmet());
const corsOptions = { origin: true, credentials: true };
app.use(cors(corsOptions));
// Explicitly enable preflight for all routes with the same CORS config
app.options('*', cors(corsOptions));

// Django/PostgreSQL owns dynamic role registration, MFA, face enrollment,
// and approval workflows. Keep this before Express body parsing so multipart
// files and large base64 face payloads stream through unchanged.
app.use([
  '/api/auth/register',
  '/api/auth/login',
  '/api/auth/login/start',
  '/api/auth/otp/verify',
  '/api/auth/face/verify',
  '/api/auth/email/verify',
  '/api/auth/refresh',
  '/api/users/pending-approvals',
  '/api/users/profile',
  /^\/api\/users\/\d+\/status/
], djangoAuthProxy);

app.use(express.json({ limit: '20mb' }));
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/clinic', clinicRoutes);

// Proxy all other /api/* requests to Django (port 8000)
app.use('/api', createProxyMiddleware({
  target: 'http://localhost:8000',
  changeOrigin: true,
  pathRewrite: { '^/api': '/api' },
  onProxyReq: (proxyReq, req) => {
    // Forward JWT if present
    if (req.user) proxyReq.setHeader('X-User-Id', req.user.id);
  }
}));

app.get('/health', (req, res) => res.send('OK'));

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;
