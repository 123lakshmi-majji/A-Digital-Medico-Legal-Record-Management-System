const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { sendToOCR } = require('../services/ocrClient');
const logger = require('../utils/logger');

/**
 * Upload and process a file (PDF or image)
 * Sends file to OCR service, then forwards evidence data to Django
 */
exports.uploadFile = async (req, res, next) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Check if user is authenticated
    if (!req.user) {
      fs.unlinkSync(req.file.path);
      return res.status(401).json({ message: 'Unauthorized' });
    }

    logger.info(`Processing file: ${req.file.filename}`);

    // Step 1: Send file to OCR service for text extraction
    let extractedText = '';
    try {
      extractedText = await sendToOCR(req.file.path);
      logger.info(`OCR extraction successful for file: ${req.file.filename}`);
    } catch (ocrErr) {
      logger.error(`OCR service error: ${ocrErr.message}`);
      fs.unlinkSync(req.file.path);
      return res.status(503).json({
        message: 'OCR service unavailable',
        error: ocrErr.message
      });
    }

    // Step 2: Prepare evidence data for Django
    const evidenceData = {
      title: req.body.title || req.file.originalname,
      file_name: req.file.filename,
      file_path: req.file.path,
      file_size: req.file.size,
      file_type: req.file.mimetype,
      extracted_text: extractedText,
      uploaded_by: req.user.id,
      case_id: req.body.case_id || null,
      investigation_id: req.body.investigation_id || null,
      description: req.body.description || '',
      uploaded_at: new Date().toISOString()
    };

    // Step 3: Forward to Django backend
    const authHeader = req.headers.authorization;
    try {
      const djangoResponse = await axios.post(
        `${process.env.DJANGO_API_URL || 'http://localhost:8000'}/api/evidence/`,
        evidenceData,
        {
          headers: {
            'Authorization': authHeader || '',
            'Content-Type': 'application/json',
            'X-User-Id': req.user.id
          },
          timeout: 30000
        }
      );

      logger.info(`Evidence stored in Django: ${djangoResponse.data.id}`);

      // Step 4: Cleanup temporary file
      fs.unlinkSync(req.file.path);

      // Return Django response
      res.status(201).json({
        message: 'File uploaded and processed successfully',
        evidence: djangoResponse.data
      });
    } catch (djangoError) {
      logger.error(`Django API error: ${djangoError.message}`);
      
      // Cleanup file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      const statusCode = djangoError.response?.status || 500;
      const errorMessage = djangoError.response?.data?.message || 'Failed to store evidence in database';

      return res.status(statusCode).json({
        message: errorMessage,
        error: djangoError.message
      });
    }
  } catch (error) {
    logger.error(`Unexpected error in uploadFile: ${error.message}`);

    // Cleanup file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        logger.error(`Failed to cleanup file: ${unlinkError.message}`);
      }
    }

    next(error);
  }
};

/**
 * Get uploaded file (for download)
 */
exports.getFile = async (req, res, next) => {
  try {
    const { fileId } = req.params;

    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Fetch file metadata from Django
    const authHeader = req.headers.authorization;
    const djangoResponse = await axios.get(
      `${process.env.DJANGO_API_URL || 'http://localhost:8000'}/api/evidence/${fileId}/`,
      {
        headers: {
          'Authorization': authHeader || '',
          'X-User-Id': req.user.id
        }
      }
    );

    const filePath = djangoResponse.data.file_path;

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found' });
    }

    res.download(filePath, djangoResponse.data.file_name);
  } catch (error) {
    logger.error(`Error retrieving file: ${error.message}`);
    next(error);
  }
};