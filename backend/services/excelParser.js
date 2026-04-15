const ExcelJS = require('exceljs');
const { Readable } = require('stream');

/**
 * Parses an Excel buffer and returns rows where Status = "To be done".
 * Expected column headers (case-insensitive):
 *   Application, TechStack, ProcessName, ProcessDescription, Status
 */
async function parsePendingRows(buffer) {
  const workbook = new ExcelJS.Workbook();
  const stream = Readable.from(buffer);
  await workbook.xlsx.read(stream);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) return [];

  // Read header row (first row with values)
  let headerRow = null;
  let headerRowNumber = 0;
  worksheet.eachRow((row, rowNum) => {
    if (!headerRow) {
      const values = row.values.slice(1); // index 0 is empty in exceljs
      if (values.some((v) => v !== null && v !== undefined && String(v).trim() !== '')) {
        headerRow = values.map((v) => String(v || '').trim());
        headerRowNumber = rowNum;
      }
    }
  });

  if (!headerRow) return [];

  // Map header names to column indices (0-based within our slice)
  const findIndex = (target) =>
    headerRow.findIndex((h) => h.toLowerCase() === target.toLowerCase());

  const appIdx = findIndex('Application');
  const techIdx = findIndex('TechStack');
  const processNameIdx = findIndex('ProcessName');
  const descIdx = findIndex('ProcessDescription');
  const statusIdx = findIndex('Status');

  const pending = [];

  worksheet.eachRow((row, rowNum) => {
    if (rowNum <= headerRowNumber) return;

    const values = row.values.slice(1); // 1-based → 0-based

    const getCellText = (idx) => {
      if (idx < 0) return '';
      const val = values[idx];
      if (val === null || val === undefined) return '';
      if (typeof val === 'object' && val.text) return String(val.text).trim(); // rich text
      return String(val).trim();
    };

    const status = getCellText(statusIdx);
    if (status.toLowerCase() !== 'to be done') return;

    pending.push({
      application: getCellText(appIdx),
      techStack: getCellText(techIdx),
      processName: getCellText(processNameIdx),
      processDescription: getCellText(descIdx),
      status,
    });
  });

  return pending;
}

module.exports = { parsePendingRows };
