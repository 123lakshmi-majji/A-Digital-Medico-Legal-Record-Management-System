const db = require('../config/db');

const User = {
  findByEmail: async (email) => {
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
  },
  findById: async (id) => {
    const [rows] = await db.query(
      `SELECT u.id, u.email, u.role, u.auth_provider, u.is_active,
              u.display_name, up.full_name
         FROM users u
         LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.id = ?
        LIMIT 1`,
      [id]
    );
    return rows[0];
  },
  updateRefreshToken: async (userId, refreshToken) => {
    await db.query('UPDATE users SET refresh_token = ? WHERE id = ?', [refreshToken, userId]);
  }
};
module.exports = User;
