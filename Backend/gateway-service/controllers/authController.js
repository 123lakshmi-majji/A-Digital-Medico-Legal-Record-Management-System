const bcrypt = require('bcryptjs');
const db = require('../config/db');
const logger = require('../utils/logger');
const { generateTokens, verifyRefreshToken } = require('../services/tokenService');

const PASSWORD_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
const DEFAULT_ROLE = process.env.DEFAULT_REGISTER_ROLE || 'patient';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = new Set(['admin', 'doctor', 'patient', 'legal_authority']);

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();

const fail = (res, status, code, message, field) =>
  res.status(status).json({ success: false, code, field, message, detail: message });

const logAuth = (level, message, req, metadata = {}) => {
  logger[level](message, {
    path: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    ...metadata
  });
};

const toPublicUser = (user) => ({
  id: user.id,
  fullName: user.full_name || user.display_name || '',
  email: user.email,
  role: user.role,
  authProvider: user.auth_provider || 'local'
});

const findUserByEmail = async (email) => {
  const [rows] = await db.query(
    `SELECT u.id, u.email, u.password_hash, u.role, u.auth_provider, u.is_active,
            u.display_name, up.full_name
       FROM users u
       LEFT JOIN user_profiles up ON up.user_id = u.id
      WHERE LOWER(u.email) = LOWER(?)
      LIMIT 1`,
    [email]
  );
  return rows[0];
};

const validateRegistration = ({ fullName, email, password, confirmPassword }) => {
  if (!fullName || !String(fullName).trim()) return { field: 'fullName', message: 'Full Name is required' };
  if (!email || !String(email).trim()) return { field: 'email', message: 'Email Address is required' };
  if (!EMAIL_REGEX.test(email)) return { field: 'email', message: 'Invalid email format' };
  if (!password) return { field: 'password', message: 'Password is required' };
  if (String(password).length < 8) return { field: 'password', message: 'Password must contain at least 8 characters' };
  if (!confirmPassword) return { field: 'confirmPassword', message: 'Confirm Password is required' };
  if (password !== confirmPassword) return { field: 'confirmPassword', message: 'Password and Confirm Password must match' };
  return null;
};

exports.register = async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    const fullName = String(req.body.fullName || req.body.full_name || '').trim();
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword || req.body.confirm_password;
    const requestedRole = req.body.role || DEFAULT_ROLE;
    const role = ALLOWED_ROLES.has(requestedRole) ? requestedRole : DEFAULT_ROLE;

    logAuth('info', 'Registration request received', req, { email, role });

    const validationError = validateRegistration({ fullName, email, password, confirmPassword });
    if (validationError) {
      logAuth('warn', 'Registration validation failed', req, { email, ...validationError });
      return fail(res, 400, 'validation_error', validationError.message, validationError.field);
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      logAuth('warn', 'Registration failed: duplicate email', req, { email, existingUserId: existing.id });
      return fail(res, 409, 'email_already_exists', 'Email already exists', 'email');
    }

    const passwordHash = await bcrypt.hash(password, PASSWORD_ROUNDS);

    await connection.beginTransaction();
    const [result] = await connection.query(
      `INSERT INTO users (email, password_hash, role, auth_provider, display_name, email_verified, is_active)
       VALUES (?, ?, ?, 'local', ?, TRUE, TRUE)`,
      [email, passwordHash, role, fullName]
    );
    await connection.query(
      `INSERT INTO user_profiles (user_id, full_name)
       VALUES (?, ?)`,
      [result.insertId, fullName]
    );
    await connection.commit();

    logAuth('info', 'Registration successful', req, { userId: result.insertId, email, role });
    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: { id: result.insertId, fullName, email, role }
    });
  } catch (err) {
    await connection.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      logAuth('warn', 'Registration failed: database duplicate key', req, { sqlMessage: err.sqlMessage });
      return fail(res, 409, 'email_already_exists', 'Email already exists', 'email');
    }
    logAuth('error', 'Registration failed: server error', req, { error: err.message });
    next(err);
  } finally {
    connection.release();
  }
};

exports.login = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;

    logAuth('info', 'Login request received', req, { email });

    if (!email) return fail(res, 400, 'validation_error', 'Email Address is required', 'email');
    if (!EMAIL_REGEX.test(email)) return fail(res, 400, 'invalid_email', 'Invalid email', 'email');
    if (!password) return fail(res, 400, 'validation_error', 'Password is required', 'password');

    const user = await findUserByEmail(email);
    if (!user) {
      logAuth('warn', 'Login failed: user not found', req, { email });
      return fail(res, 404, 'user_not_found', 'User not found', 'email');
    }

    if (!user.is_active) {
      logAuth('warn', 'Login failed: inactive account', req, { userId: user.id, email });
      return fail(res, 403, 'account_disabled', 'This account is disabled', 'email');
    }

    if ((user.auth_provider || 'local') !== 'local' || !user.password_hash) {
      logAuth('warn', 'Login failed: unsupported provider for password login', req, {
        userId: user.id,
        email,
        authProvider: user.auth_provider
      });
      return fail(res, 409, 'identity_provider_mismatch', 'This account was registered with a different sign-in method', 'email');
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      logAuth('warn', 'Login failed: incorrect password', req, { userId: user.id, email });
      return fail(res, 401, 'incorrect_password', 'Incorrect password', 'password');
    }

    const publicUser = toPublicUser(user);
    const { accessToken, refreshToken } = generateTokens(publicUser);
    await db.query('UPDATE users SET refresh_token = ?, last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [refreshToken, user.id]);

    logAuth('info', 'Login successful', req, { userId: user.id, email, role: user.role });
    return res.json({
      success: true,
      message: 'Login successful',
      accessToken,
      refreshToken,
      token: accessToken,
      user: publicUser
    });
  } catch (err) {
    logAuth('error', 'Login failed: server error', req, { error: err.message });
    next(err);
  }
};

exports.refresh = async (req, res) => {
  const refreshToken = req.body.refreshToken || req.body.refresh;
  if (!refreshToken) return fail(res, 401, 'refresh_token_required', 'Refresh token is required');
  try {
    const decoded = verifyRefreshToken(refreshToken);
    const [rows] = await db.query(
      `SELECT u.id, u.email, u.role, u.auth_provider, u.is_active, u.display_name, up.full_name
         FROM users u
         LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.id = ? AND u.refresh_token = ? AND u.is_active = TRUE
        LIMIT 1`,
      [decoded.id, refreshToken]
    );
    if (rows.length === 0) return fail(res, 403, 'refresh_token_invalid', 'Invalid refresh token');
    const { accessToken } = generateTokens(toPublicUser(rows[0]));
    res.json({ success: true, accessToken });
  } catch (err) {
    return fail(res, 403, 'refresh_token_invalid', 'Invalid refresh token');
  }
};

exports.logout = async (req, res, next) => {
  try {
    const refreshToken = req.body.refreshToken || req.body.refresh;
    if (refreshToken) {
      await db.query('UPDATE users SET refresh_token = NULL WHERE refresh_token = ?', [refreshToken]);
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};
