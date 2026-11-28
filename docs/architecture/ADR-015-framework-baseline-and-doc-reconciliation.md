# ADR-015 — Framework baseline and architecture-document reconciliation

- **Task/ADR:** T-003 / ADR-015
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-015-framework-baseline-and-doc-reconciliation.md`.

## Context

ADR-001 installed Next.js 16.4.6 and React 19, while `AGENTS.md`, `technical-standards.md`, and the ADR index were stale. `packages/blocks` still declared React 18 peers, and ADR-005/006 were not transcribed. The earlier evaluation lease did not permit editing those authoritative files.

## Decision

- Treat ADR-001 plus installed configuration as authoritative for new code: Next 16.4.6, React 19.x, ESM, strict TypeScript, pnpm 9 workspaces, Turborepo, and Vitest. Do not write React 18 compatibility shims.
- Update `AGENTS.md`, `technical-standards.md`, and `docs/architecture/README.md`, and transcribe ADR-005 onward into `docs/architecture/` in an approved documentation task.
- The earlier `DECISION-004` "no modules/*" statement was scoped to the prior foundation phase and is superseded for the redesign by the later user decision recorded in ADR-007.
- Fix `packages/blocks` React 18 peers in a separate defect task with a lockfile refresh; the architectural evaluation itself changes no dependency direction or public interface.

## Consequences

Implementers receive one unambiguous framework baseline and bounded documentation/defect follow-ups. Until those follow-ups land, stale documentation is a known condition; no compatibility code is added and runtime behavior is unchanged by this decision.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
