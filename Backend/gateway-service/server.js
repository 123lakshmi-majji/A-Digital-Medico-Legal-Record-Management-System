const app = require('./app');
const pool = require('./config/db');
const logger = require('./utils/logger');
const { ensureAuthSchema } = require('./services/authSchemaService');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5000;
const LOG_FILE = path.join(__dirname, 'gateway-debug.log');

function logToFile(msg) {
  const timestamp = new Date().toISOString();
  fs.appendFileSync(LOG_FILE, `[${timestamp}] ${msg}\n`);
}

// Force the process to stay alive indefinitely
process.stdin.resume(); // prevents automatic exit when event loop empties
setInterval(() => {
  logToFile('Heartbeat - process alive');
}, 5000);

// Log any exit attempt
process.on('exit', (code) => {
  logToFile(`Process exiting with code ${code}`);
});

// Global error handlers
process.on('unhandledRejection', (reason) => {
  logToFile(`UNHANDLED REJECTION: ${reason}`);
  console.error('UNHANDLED REJECTION:', reason);
});
process.on('uncaughtException', (err) => {
  logToFile(`UNCAUGHT EXCEPTION: ${err.stack}`);
  console.error('UNCAUGHT EXCEPTION:', err);
});

const startServer = (dbReady) => {
  logToFile('Calling app.listen...');
  const server = app.listen(PORT, '0.0.0.0', () => {
    logToFile(`Server listen callback executed on port ${PORT}`);
    console.log('\n✅ Gateway Service Started');
    console.log(`  Port: ${PORT}`);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`  Clinic API: http://localhost:${PORT}/api/clinic`);
    console.log(`  Health Check: http://localhost:${PORT}/health`);
    if (!dbReady) console.log('  MySQL unavailable: JSON-backed clinic routes are still available.\n');
    else console.log('');
  });

  server.on('error', (err) => {
    logToFile(`Server error: ${err.code} - ${err.message}`);
    console.error(`Server error: ${err.message}`);
    // Don't exit – keep the process alive for debugging
  });

  // Also log when server is actually listening
  server.on('listening', () => {
    logToFile('Server "listening" event fired');
  });
};

// MySQL connection – don't crash on failure
pool.getConnection()
  .then(async conn => {
    logToFile('MySQL connected');
    conn.release();
    // await ensureAuthSchema(); // keep commented for now
    startServer(true);
  })
  .catch(err => {
    logToFile(`MySQL connection failed: ${err.message}`);
    console.warn('⚠️ MySQL connection failed; starting gateway with JSON store only.');
    startServer(false);
  });