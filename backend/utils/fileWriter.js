const fs = require('fs');
const path = require('path');

const OUTPUT_WORKSPACE = process.env.OUTPUT_WORKSPACE || 'D:\\AI\\EmployeeManagement';

/**
 * Writes generated files to the output workspace.
 * Files are placed at: {OUTPUT_WORKSPACE}/{application}/{processName}/{file.path}
 *
 * @param {string} application - Application name (used as folder)
 * @param {string} processName - Process name (used as subfolder)
 * @param {Array<{path: string, content: string}>} files - Files to write
 * @returns {Array<string>} - List of absolute paths that were written
 */
function writeGeneratedFiles(application, processName, files) {
  const writtenPaths = [];

  // Sanitize folder names (remove characters unsafe for directory names)
  const sanitize = (name) => name.replace(/[<>:"/\\|?*]/g, '_').trim();

  const baseDir = path.join(OUTPUT_WORKSPACE, sanitize(application), sanitize(processName));

  for (const file of files) {
    if (!file.path || !file.content) {
      console.warn('Skipping file with missing path or content:', file);
      continue;
    }

    // Normalize separators and strip any leading slashes or drive letters
    const normalizedRelPath = file.path
      .replace(/\\/g, '/')
      .replace(/^[A-Za-z]:\//, '')
      .replace(/^\/+/, '');

    const absolutePath = path.join(baseDir, normalizedRelPath);
    const dir = path.dirname(absolutePath);

    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(absolutePath, file.content, 'utf8');

    writtenPaths.push(absolutePath);
    console.log(`Written: ${absolutePath}`);
  }

  return writtenPaths;
}

module.exports = { writeGeneratedFiles };
