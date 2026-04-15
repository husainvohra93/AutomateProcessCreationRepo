const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Delimiter-based format avoids JSON string escaping (\n → \\n, " → \", etc.)
// which was causing responses to exceed token limits.
// Each file is wrapped in unambiguous delimiters; content is written verbatim.
const SYSTEM_PROMPT = `You are an expert code generation agent. Given an application name, tech stack, process name, and process description, you generate complete, production-ready code files.

Output each file using EXACTLY this delimiter format — no JSON, no markdown, no explanation:

===FILE: relative/path/to/ClassName.java===
<full file content here>
===ENDFILE===

Rules:
- Use the delimiter format above for EVERY file. Do not deviate.
- Generate ALL files needed: for Spring Boot include Model, Repository, Service, Controller; for React include the form component
- Spring Boot + MongoDB: use @Document, @Id, Spring Data MongoDB Repository, @RestController
- React: functional components with hooks (useState), fetch or axios for API calls
- Use Lombok (@Data, @NoArgsConstructor, @AllArgsConstructor) to keep Java classes concise
- Package name: com.example.{applicationNameLower} (lowercase, no spaces)
- Spring Boot file paths: backend/src/main/java/com/example/{app}/{layer}/{ClassName}.java
- React file paths: frontend/src/components/{ComponentName}.tsx
- Also generate: backend/src/main/resources/application.properties and backend/pom.xml
- No extra commentary before or after the files`;

/**
 * Parses Claude's delimiter-based response into an array of { path, content }.
 */
function parseDelimitedResponse(text) {
  const files = [];
  // Match ===FILE: <path>=== ... ===ENDFILE===  (non-greedy, dot matches newline)
  const pattern = /===FILE:\s*(.+?)===([\s\S]*?)===ENDFILE===/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const path = match[1].trim();
    const content = match[2].replace(/^\n/, '').replace(/\n$/, ''); // trim one leading/trailing newline only
    if (path) files.push({ path, content });
  }
  return files;
}

/**
 * Calls Claude to generate code files for a given process row.
 * Returns an array of { path, content } objects.
 */
async function generateProcessCode(row) {
  const { application, techStack, processName, processDescription } = row;

  const userMessage = `Application: ${application}
TechStack: ${techStack}
ProcessName: ${processName}
ProcessDescription: ${processDescription}

Generate all necessary code files for this process using the ===FILE:=== delimiter format.`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 16000,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  const stopReason = message.stop_reason;
  const responseText = message.content[0].text;

  console.log(`[claudeAgent] stop_reason=${stopReason}, response length=${responseText.length} chars`);

  if (stopReason === 'max_tokens') {
    console.warn('[claudeAgent] Response was truncated — attempting partial parse');
  }

  const files = parseDelimitedResponse(responseText);

  if (files.length === 0) {
    throw new Error(
      `Claude returned no parseable files (stop_reason=${stopReason}).\nResponse preview:\n${responseText.slice(0, 500)}`
    );
  }

  console.log(`[claudeAgent] Parsed ${files.length} file(s): ${files.map((f) => f.path).join(', ')}`);
  return files;
}

module.exports = { generateProcessCode };
