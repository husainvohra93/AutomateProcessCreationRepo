const express = require('express');
const multer = require('multer');
const { parsePendingRows } = require('../services/excelParser');
const { generateProcessCode } = require('../services/claudeAgent');
const { writeGeneratedFiles } = require('../utils/fileWriter');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /api/process-excel
 * Accepts: multipart/form-data with field "file" (Excel)
 * Returns: { results: [...], totalPending, totalSuccess, totalError }
 */
router.post('/process-excel', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Use field name "file".' });
  }

  const ext = (req.file.originalname || '').toLowerCase();
  if (!ext.endsWith('.xlsx') && !ext.endsWith('.xls')) {
    return res.status(400).json({ error: 'Only .xlsx and .xls files are supported.' });
  }

  let pendingRows;
  try {
    pendingRows = await parsePendingRows(req.file.buffer);
  } catch (err) {
    return res.status(422).json({ error: `Failed to parse Excel: ${err.message}` });
  }

  if (pendingRows.length === 0) {
    return res.json({
      message: 'No rows with Status = "To be done" found.',
      results: [],
      totalPending: 0,
      totalSuccess: 0,
      totalError: 0,
    });
  }

  const results = [];

  for (const row of pendingRows) {
    const { application, processName } = row;
    console.log(`\nProcessing: [${application}] ${processName}`);

    try {
      const files = await generateProcessCode(row);
      const writtenPaths = writeGeneratedFiles(application, processName, files);

      results.push({
        application,
        processName,
        status: 'success',
        fileCount: writtenPaths.length,
        files: writtenPaths,
      });
    } catch (err) {
      console.error(`Error processing [${application}] ${processName}:`, err.message);
      results.push({
        application,
        processName,
        status: 'error',
        error: err.message,
        files: [],
      });
    }
  }

  const totalSuccess = results.filter((r) => r.status === 'success').length;
  const totalError = results.filter((r) => r.status === 'error').length;

  res.json({
    totalPending: pendingRows.length,
    totalSuccess,
    totalError,
    results,
  });
});

module.exports = router;
