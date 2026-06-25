const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadFile, getFile } = require('../controllers/fileController');
const upload = require('../utils/multerConfig');

const router = express.Router();

// Upload evidence file
router.post('/evidence', authMiddleware, upload.single('file'), uploadFile);

// Download evidence file
router.get('/evidence/:fileId', authMiddleware, getFile);

module.exports = router;