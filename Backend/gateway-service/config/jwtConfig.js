module.exports = {
  accessTokenSecret: process.env.JWT_SECRET || 'your_access_secret',
  refreshTokenSecret: process.env.JWT_REFRESH_SECRET || 'your_refresh_secret',
  accessTokenExpiry: '15m',
  refreshTokenExpiry: '7d'
};