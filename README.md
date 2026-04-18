# AutomateProcessCreation

An AI-powered tool that reads an Excel sheet of pending development processes and uses Claude (Anthropic) to auto-generate production-ready code files for each one.

---

## High-Level Design (HLD)

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER (Browser)                              │
│              Drag & drop / select Excel file (.xlsx/.xls)           │
└────────────────────────────┬────────────────────────────────────────┘
                             │  multipart/form-data POST
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     FRONTEND  (React + Vite)                        │
│   FileUpload.tsx ──► axios POST /api/process-excel                  │
│   ProcessResults.tsx ◄── renders success/error per row             │
└────────────────────────────┬────────────────────────────────────────┘
                             │  HTTP  (localhost:5173 → localhost:3001)
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     BACKEND  (Express.js)                           │
│                                                                     │
│   server.js  →  routes/process.js  →  services/excelParser.js      │
│                                   →  services/claudeAgent.js        │
│                                   →  utils/fileWriter.js            │
└────────────────────────────┬────────────────────────────────────────┘
                             │  HTTPS  (Anthropic SDK)
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   CLAUDE API  (claude-sonnet-4-6)                   │
│   Receives system prompt + user message → returns delimited files   │
└────────────────────────────┬────────────────────────────────────────┘
                             │  fs.writeFileSync
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   OUTPUT WORKSPACE  (local disk)                    │
│   {OUTPUT_WORKSPACE}/{Application}/{ProcessName}/...generated files  │
└─────────────────────────────────────────────────────────────────────┘
```

**Three logical layers:**
1. **Frontend** — file picker UI, sends Excel to backend, renders results
2. **Backend** — parses Excel, builds prompts, calls Claude, writes files to disk
3. **Claude API** — generates all code files from a structured prompt

---

## Low-Level Design (LLD)

### Complete request flow — file by file

```
FileUpload.tsx
│
│  User clicks "Process Excel"
│  formData.append('file', selectedFile)
│  axios.post('/api/process-excel', formData)   [5 min timeout]
│
└──► server.js
      │
      │  require('dotenv').config()              loads ANTHROPIC_API_KEY,
      │                                          OUTPUT_WORKSPACE, PORT
      │  app.use('/api', processRoutes)
      │
      └──► routes/process.js  [POST /api/process-excel]
            │
            │  multer({ storage: memoryStorage() })
            │  req.file.buffer  ◄── Excel bytes held in RAM (never on disk)
            │  validate extension (.xlsx / .xls)
            │
            ├──► services/excelParser.js  parsePendingRows(buffer)
            │     │
            │     │  ExcelJS reads buffer as stream
            │     │  Locate first non-empty row → treat as header
            │     │  Map columns: Application, TechStack, ProcessName,
            │     │               ProcessDescription, Status
            │     │  Filter rows where Status (case-insensitive) = "to be done"
            │     │
            │     └── returns  Array<{ application, techStack,
            │                          processName, processDescription, status }>
            │
            │  if pendingRows.length === 0 → return early with empty results
            │
            │  for each pendingRow:
            │
            ├──► services/claudeAgent.js  generateProcessCode(row)
            │     │
            │     │  [STARTUP - loaded once when module is required]
            │     │  services/promptLoader.js  loadSystemPrompt()
            │     │    ├── prompts/instructions.md  (output format rules)
            │     │    ├── prompts/skills.md        (tech stack knowledge)
            │     │    └── prompts/requirements.md  (what files to generate)
            │     │    └── concatenated → SYSTEM_PROMPT string
            │     │
            │     │  [PER REQUEST]
            │     │  build userMessage:
            │     │    "Application: {application}
            │     │     TechStack: {techStack}
            │     │     ProcessName: {processName}
            │     │     ProcessDescription: {processDescription}
            │     │     Generate all necessary code files..."
            │     │
            │     │  client.messages.create({
            │     │    model: 'claude-sonnet-4-6',
            │     │    max_tokens: 16000,
            │     │    system: SYSTEM_PROMPT,
            │     │    messages: [{ role: 'user', content: userMessage }]
            │     │  })
            │     │
            │     │  ◄── Claude returns text with delimited file blocks:
            │     │      ===FILE: path/to/File.java===
            │     │      <content>
            │     │      ===ENDFILE===
            │     │
            │     │  parseDelimitedResponse(responseText)
            │     │    regex: /===FILE:\s*(.+?)===([\s\S]*?)===ENDFILE===/g
            │     │    extract path + content per match
            │     │
            │     └── returns  Array<{ path: string, content: string }>
            │
            ├──► utils/fileWriter.js  writeGeneratedFiles(application, processName, files)
            │     │
            │     │  sanitize(application) → remove unsafe chars
            │     │  sanitize(processName)  → remove unsafe chars
            │     │  baseDir = OUTPUT_WORKSPACE / application / processName
            │     │
            │     │  for each { path, content }:
            │     │    absolutePath = baseDir / normalized(path)
            │     │    fs.mkdirSync(dir, { recursive: true })
            │     │    fs.writeFileSync(absolutePath, content, 'utf8')
            │     │
            │     └── returns  Array<string>  (absolute paths written)
            │
            │  push result: { application, processName, status,
            │                 fileCount, files }   or   { error }
            │
            └── res.json({
                  totalPending, totalSuccess, totalError,
                  results: [...]
                })

◄──── axios receives response
      App.tsx state updated
      ProcessResults.tsx renders per-row cards
```

---

### File responsibilities

| File | Responsibility |
|------|---------------|
| [frontend/src/components/FileUpload.tsx](frontend/src/components/FileUpload.tsx) | Drag-and-drop UI, file validation, sends `multipart/form-data` POST |
| [frontend/src/components/ProcessResults.tsx](frontend/src/components/ProcessResults.tsx) | Renders success/error result cards from API response |
| [frontend/src/App.tsx](frontend/src/App.tsx) | Root state: holds `ApiResponse`, passes callbacks to child components |
| [backend/server.js](backend/server.js) | Express bootstrap — loads `.env`, mounts routes, starts HTTP server |
| [backend/routes/process.js](backend/routes/process.js) | Route handler — orchestrates Excel parse → Claude → file write loop |
| [backend/services/excelParser.js](backend/services/excelParser.js) | Reads Excel buffer, returns rows with `Status = "To be done"` |
| [backend/services/promptLoader.js](backend/services/promptLoader.js) | Reads `.md` files once at startup, assembles system prompt string |
| [backend/services/claudeAgent.js](backend/services/claudeAgent.js) | Builds user message, calls Claude API, parses delimited response |
| [backend/utils/fileWriter.js](backend/utils/fileWriter.js) | Writes generated `{ path, content }` pairs to `OUTPUT_WORKSPACE` on disk |
| [backend/prompts/instructions.md](backend/prompts/instructions.md) | Agent output format rules (delimiter syntax, no commentary) |
| [backend/prompts/skills.md](backend/prompts/skills.md) | Tech stack conventions (Spring Boot, MongoDB, React, file paths) |
| [backend/prompts/requirements.md](backend/prompts/requirements.md) | Required files to always generate per tech stack |

---

### Data shape at each stage

```
Excel row (raw)
  → { application, techStack, processName, processDescription, status }

User message sent to Claude
  → plain text with 4 labelled fields + instruction

Claude response
  → raw text with N delimited blocks (===FILE:...===ENDFILE===)

Parsed files
  → Array<{ path: string, content: string }>

Written output
  → Array<string>  (absolute disk paths)

API response
  → { totalPending, totalSuccess, totalError,
      results: Array<{ application, processName, status, fileCount, files[] }> }
```

---

## Project structure

```
AutomateProcessCreation/
├── backend/
│   ├── prompts/
│   │   ├── instructions.md     # output format rules
│   │   ├── skills.md           # tech stack knowledge
│   │   └── requirements.md     # required files per stack
│   ├── routes/
│   │   └── process.js          # POST /api/process-excel
│   ├── services/
│   │   ├── claudeAgent.js      # Claude API call + response parser
│   │   ├── excelParser.js      # Excel → pending rows
│   │   └── promptLoader.js     # assembles system prompt from .md files
│   ├── utils/
│   │   └── fileWriter.js       # writes files to OUTPUT_WORKSPACE
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.tsx
    │   └── components/
    │       ├── FileUpload.tsx
    │       └── ProcessResults.tsx
    └── package.json
```

---

## Setup

### Prerequisites

- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env and fill in your values
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and the backend on `http://localhost:3001` by default.

---

## Environment variables (`backend/.env`)

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `OUTPUT_WORKSPACE` | Absolute path where generated files will be written |
| `PORT` | Port for the Express server (default: `3001`) |

---

## Excel format

| Column | Description |
|---|---|
| `Application` | Name of the application (e.g. `EmployeeManagement`) |
| `TechStack` | Tech stack (e.g. `Spring Boot + MongoDB + React`) |
| `ProcessName` | Name of the process (e.g. `Leave Request`) |
| `ProcessDescription` | Plain-English description of what the process does |
| `Status` | Rows with `To be done` are processed; others are skipped |
