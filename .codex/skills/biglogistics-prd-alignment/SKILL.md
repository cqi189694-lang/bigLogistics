---
name: biglogistics-prd-alignment
description: Audit the Big Logistics system against the repo PRD sources, identify requirement gaps, and continue module-by-module alignment across frontend, backend, routing, permissions, workflows, and reports. Use when Codex needs to check whether a module, page, or business flow matches the PRD, summarize deviations, or implement missing functionality to align the actual system with the PRD.
---

# Biglogistics PRD Alignment

Align the implemented Big Logistics system to the project PRD sources. Use exact repo files as evidence and keep document priority explicit.

## Workflow

1. Set the scope first.
   - If the user names a first-level module, stay inside that module.
   - If the user says "继续", read `docs/PRD_ALIGNMENT_EXECUTION_BOARD.md` and the latest related acceptance doc before choosing the next gap.
   - If the request is broad, default to one first-level module or one concrete page/workflow at a time.

2. Load sources in priority order.
   - Start with `references/source-map.md`.
   - Treat `大后勤管理系统产品需求文档（PRD） - 研发版本.docx` as the highest-priority source.
   - Use derived repo docs only as support: menu structure, page interaction, database design, module acceptance docs.
   - If the docx cannot be parsed in the current environment, say so and explicitly mark the comparison as based on derived sources.

3. Inspect the implementation before judging gaps.
   - Frontend: routes, pages, components, API calls, permission gating, export/print/template entry points.
   - Backend: routes, controllers, services, repositories, seeded/mock data, permission checks, workflow/status logic.
   - For wide scans or "what is still unfinished" requests, run `node scripts/prd-alignment-audit.mjs`.

4. Compare with the categories in `references/checklist.md`.
   - Cover navigation, page structure, fields, actions, validations, permissions, status flow, data/API support, exports/prints/templates/logs, and audit/progress docs.

5. Report gaps as a 3-way comparison.
   - What the original PRD requires.
   - What supporting derived docs say, if used.
   - What the current system actually does, with file references.

6. If the user asks to align the module, implement the smallest end-to-end changes needed.
   - Prefer fixing real behavior instead of adding placeholder UI.
   - Update the relevant module acceptance doc and `docs/PRD_ALIGNMENT_EXECUTION_BOARD.md` when the change materially advances alignment.
   - Verify with the narrowest meaningful checks: builds, tests, or targeted API/page validation.

## Output Rules

When auditing, keep the result in this order:

1. Scope checked.
2. Sources used and priority.
3. Current implementation summary.
4. Gap list ordered by impact.
5. Alignment result or next implementation plan.
6. Verification and residual risks.

## Guardrails

- Do not invent requirements not present in the PRD or supporting docs.
- Do not let acceptance docs override the original PRD.
- Clearly separate document-backed facts from inference.
- Keep changes module-scoped unless the user expands scope.
- When a mismatch spans frontend and backend, fix both sides before claiming alignment.

## Typical Requests

- `检查库房管理与 PRD 是否一致`
- `继续对齐报表中心需求`
- `核对系统管理模块并补齐 PRD 差异`

## References

- Read `references/source-map.md` at the start of each task.
- Read `references/checklist.md` before large audits or when preparing a gap list.
