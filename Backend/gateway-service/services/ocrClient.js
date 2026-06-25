const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const logger = require('../utils/logger');

/**
 * Send file to OCR service for text extraction
 * @param {string} filePath - Path to the file to process
 * @returns {Promise<string>} - Extracted text from OCR service
 */
const sendToOCR = async (filePath) => {
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));

    const response = await axios.post(
      `${process.env.OCR_SERVICE_URL || 'http://localhost:5001'}/ocr`,
      form,
      {
        headers: form.getHeaders(),
        timeout: 60000
      }
    );

    if (response.data && response.data.text) {
      logger.info(`OCR processing completed for file: ${filePath}`);
      return response.data.text;
    }

    throw new Error('OCR service did not return extracted text');
  } catch (error) {
    logger.error(`OCR service error: ${error.message}`);
    throw error;
  }
};

module.exports = {
  sendToOCR
};