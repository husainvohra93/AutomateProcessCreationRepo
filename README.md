# AutomateProcessCreation

An AI-powered tool that reads an Excel sheet of pending development processes and uses Claude (Anthropic) to auto-generate production-ready code files for each one.

## How it works

1. Upload an Excel file (`.xlsx` / `.xls`) with the following columns:

   | Column | Description |
   |---|---|
   | `Application` | Name of the application (e.g. `EmployeeManagement`) |
   | `TechStack` | Tech stack (e.g. `Spring Boot + MongoDB + React`) |
   | `ProcessName` | Name of the process (e.g. `Leave Request`) |
   | `ProcessDescription` | Plain-English description of what the process does |
   | `Status` | Rows with `To be done` are processed; others are skipped |

2. The backend parses pending rows, calls Claude to generate complete code files (models, repositories, services, controllers, React components, `pom.xml`, `application.properties`), and writes them to the configured output workspace.

3. The frontend provides a simple UI to upload the file and view results.

## Project structure

```
AutomateProcessCreation/
├── backend/          # Express.js API
│   ├── routes/       # process.js — POST /api/process-excel
│   ├── services/     # claudeAgent.js, excelParser.js
│   ├── utils/        # fileWriter.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/         # React + Vite + Tailwind
    ├── src/
    │   ├── App.tsx
    │   └── components/
    └── package.json
```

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

## Environment variables (`backend/.env`)

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `OUTPUT_WORKSPACE` | Absolute path where generated files will be written |
| `PORT` | Port for the Express server (default: `3001`) |
