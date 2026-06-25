try {
  require('./app');
  console.log('✅ app loaded successfully');
} catch (err) {
  console.error('❌ ERROR loading app:', err.message);
  console.error(err.stack);
}
