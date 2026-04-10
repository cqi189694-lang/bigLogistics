# Biglogistics Vue + Node Scaffold

This repository now contains a complete full-stack starter project:

- `frontend`: Vue 3 + Vite + Vue Router + Axios
- `backend`: Node.js + Express REST API (with file-based mock persistence)
- root workspace: one-command local development

## 1. Install

```bash
npm install
```

## 2. Run locally

```bash
npm run dev
```

Services:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000/api`

## 3. Build frontend

```bash
npm run build
```

## 4. Project structure

```text
.
├─ backend
│  ├─ data
│  │  └─ users.json
│  ├─ src
│  │  ├─ config
│  │  ├─ controllers
│  │  ├─ middleware
│  │  ├─ repositories
│  │  ├─ routes
│  │  ├─ services
│  │  └─ utils
│  └─ package.json
├─ frontend
│  ├─ src
│  │  ├─ api
│  │  ├─ components
│  │  ├─ pages
│  │  ├─ router
│  │  └─ styles
│  └─ package.json
└─ package.json
```

## 5. Included demo features

- Health check API and dashboard health card
- PRD full-module management center (`/prd-modules`)
- PRD report center (`/report-center`)
- Unified module CRUD + enable/disable + submit/approve/reject
- Template management, workflow configuration, mock export/print
- Warehouse one-click check and stock warning scan
- Report query/export/print + logs + query preference

## 6. PRD mapping

See:

- `PRD_extracted.txt` (parsed text from docx)
- `PRD_COVERAGE.md` (feature-to-code coverage matrix)
