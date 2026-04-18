const fs = require('fs');
const path = require('path');

const PROMPTS_DIR = path.join(__dirname, '..', 'prompts');

function loadPromptFile(filename) {
  return fs.readFileSync(path.join(PROMPTS_DIR, filename), 'utf8');
}

function loadSystemPrompt() {
  const instructions = loadPromptFile('instructions.md');
  const skills = loadPromptFile('skills.md');
  const requirements = loadPromptFile('requirements.md');

  return `${instructions}\n\n${skills}\n\n${requirements}`;
}

module.exports = { loadSystemPrompt };
