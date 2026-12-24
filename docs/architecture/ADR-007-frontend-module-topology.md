# ADR-007 — Frontend module topology and dependency direction

- **Task/ADR:** T-003 / ADR-007
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-007-frontend-module-topology.md`.

## Context

The original workspace had no `modules/*` pattern, and an earlier phase scoped a "no modules" decision to status-view work with no independent reuse boundary. A later user decision for the redesign required real private `@simplify-dev/*` frontend modules with explicit exports, boundaries, and ESLint rules. `apps/web` is the composition surface; `apps/registry-api` is the Node webhook receiver and is not `modules/registry`.

## Decision

- Add private (`"private": true`) modules named `@simplify-dev/module-<name>`; they are never published contracts.
- Create `modules/core` for framework-independent contracts and pure infrastructure, `modules/app` for shell/navigation/providers/hosts, and `modules/registry` for the frontend registry repository port, hooks, and view mappers with a guarded `./server` adapter.
- Create other domain modules only when their own queries, components, and fixtures exist; no placeholders and no module created merely to organize files.
- Dependency direction is strictly `core <- domains <- app <- apps/web`. `modules/app` receives nav contributions as data and never imports domain modules.
- No published package and no `apps/registry-api` package may depend on any `modules/*` package.

## Consequences

Each responsibility has one authoritative home and private modules cannot become accidental public contracts. The composition root must wire contributions explicitly, and a boundary checker must enforce the direction. The earlier "no modules" decision remains valid only for its earlier phase scope.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
