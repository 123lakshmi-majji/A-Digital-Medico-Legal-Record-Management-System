const jwt = require('jsonwebtoken');
const { accessTokenSecret, refreshTokenSecret, accessTokenExpiry, refreshTokenExpiry } = require('../config/jwtConfig');

const generateTokens = (userPayload) => {
  const payload = {
    id: userPayload.id,
    email: userPayload.email,
    role: userPayload.role,
    authProvider: userPayload.authProvider || userPayload.auth_provider || 'local'
  };
  const accessToken = jwt.sign(payload, accessTokenSecret, { expiresIn: accessTokenExpiry });
  const refreshToken = jwt.sign(payload, refreshTokenSecret, { expiresIn: refreshTokenExpiry });
  return { accessToken, refreshToken };
};

const verifyAccessToken = (token) => {
  return jwt.verify(token, accessTokenSecret);
};

const verifyRefreshToken = (token) => {
  return jwt.verify(token, refreshTokenSecret);
};

module.exports = { generateTokens, verifyAccessToken, verifyRefreshToken };
