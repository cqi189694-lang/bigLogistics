# Source Map

Use these project files in this priority order.

## 1. Highest-priority source

- `大后勤管理系统产品需求文档（PRD） - 研发版本.docx`

Treat the original PRD as the final source of truth when it is readable in the current environment.

## 2. Derived PRD documents

- `docs/PRD_FRONTEND_MENU_STRUCTURE.md`
  - Use for first-level and second-level menu structure, page grouping, and route/menu naming checks.
- `docs/PRD_PAGE_LAYOUT_INTERACTION_SPEC.md`
  - Use for page shell, layout, search area, dialog, list, and interaction expectations.
- `DATABASE_DESIGN.md`
  - Use when the alignment task includes data structures, fields, workflow persistence, or backend model design.

If any of these derived docs differ from the original PRD, the original PRD wins.

## 3. Alignment progress and acceptance notes

- `docs/PRD_ALIGNMENT_EXECUTION_BOARD.md`
- `docs/SYSTEM_MANAGEMENT_ACCEPTANCE.md`
- `docs/MASTER_DATA_ACCEPTANCE.md`
- `docs/BUSINESS_OPERATIONS_ACCEPTANCE.md`
- `docs/WAREHOUSE_MANAGEMENT_ACCEPTANCE.md`
- `docs/REPORT_CENTER_ACCEPTANCE.md`

Use these files to understand prior alignment decisions, current residual gaps, and what has already been claimed as complete. Do not treat them as higher priority than the PRD.

## 4. Existing PRD support code and data

- `scripts/prd-alignment-audit.mjs`
  - Use for a repo-wide scan of mock, TODO, or legacy markers that often correlate with unfinished PRD work.
- `backend/data/prd-db.json`
- `backend/src/config/prdModules.js`
- `backend/src/services/prdService.js`
- `backend/src/services/prdDirectService.js`
- `backend/src/controllers/prdController.js`
- `backend/src/routes/prd.js`
- `frontend/src/api/prd.js`

Use these when the task involves the repo's PRD module center, PRD metadata, or existing alignment infrastructure.

## 5. Code areas to inspect

- Frontend: `frontend/src/router*`, `frontend/src/pages`, `frontend/src/components`, `frontend/src/api`
- Backend: `backend/src/routes`, `backend/src/controllers`, `backend/src/services`, `backend/src/repositories`, `backend/data`
- Supporting docs: `docs/`, `README.md`

Inspect implementation before making claims about gaps.
