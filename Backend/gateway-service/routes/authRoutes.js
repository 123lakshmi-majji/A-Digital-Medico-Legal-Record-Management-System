const express = require('express');
const { register, login, refresh, logout } = require('../controllers/authController');
const router = express.Router();

router.post('/register', register);
router.post('/register/:role', (req, res, next) => {
  req.body.role = req.body.role || (req.params.role === 'legal-authority' ? 'legal_authority' : req.params.role);
  register(req, res, next);
});
router.post('/login', login);
router.post('/login/start', login);
router.post('/refresh', refresh);
router.post('/logout', logout);

module.exports = router;
