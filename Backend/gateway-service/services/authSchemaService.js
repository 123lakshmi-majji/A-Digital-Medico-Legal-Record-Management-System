const db = require('../config/db');
const logger = require('../utils/logger');

const columnExists = async (tableName, columnName) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return Number(rows[0]?.count || 0) > 0;
};

const addColumnIfMissing = async (tableName, columnName, ddl) => {
  if (await columnExists(tableName, columnName)) return;
  await db.query(`ALTER TABLE ${tableName} ADD COLUMN ${ddl}`);
  logger.info('Auth schema column added', { tableName, columnName });
};

const indexExists = async (tableName, indexName) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [tableName, indexName]
  );
  return Number(rows[0]?.count || 0) > 0;
};

const addIndexIfMissing = async (tableName, indexName, ddl) => {
  if (await indexExists(tableName, indexName)) return;
  await db.query(`ALTER TABLE ${tableName} ADD ${ddl}`);
  logger.info('Auth schema index added', { tableName, indexName });
};

const ensureAuthSchema = async () => {
  await addColumnIfMissing('users', 'auth_provider', "auth_provider ENUM('local','google') NOT NULL DEFAULT 'local'");
  await addColumnIfMissing('users', 'google_id', 'google_id VARCHAR(255) NULL');
  await addColumnIfMissing('users', 'display_name', 'display_name VARCHAR(255) NULL');
  await addColumnIfMissing('users', 'email_verified', 'email_verified BOOLEAN NOT NULL DEFAULT FALSE');
  await addColumnIfMissing('users', 'last_login_at', 'last_login_at TIMESTAMP NULL');
  await addIndexIfMissing('users', 'idx_auth_provider', 'INDEX idx_auth_provider (auth_provider)');
  await addIndexIfMissing('users', 'idx_google_id', 'UNIQUE INDEX idx_google_id (google_id)');
};

module.exports = { ensureAuthSchema };
