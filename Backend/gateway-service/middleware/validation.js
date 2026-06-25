const { body, validationResult } = require('express-validator');

exports.validateLogin = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').optional().isIn(['admin', 'doctor', 'patient', 'legal_authority']),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        code: 'validation_error',
        message: 'Please enter a valid email and password.',
        errors: errors.array()
      });
    }
    next();
  }
];
