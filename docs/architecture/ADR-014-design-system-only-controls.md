# ADR-014 — Design-system-only interactive controls

- **Task/ADR:** T-003 / ADR-014
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-014-design-system-only-controls.md`.

## Context

The user required every interactive control to come from the design-system layer, but lint rules did not enforce JSX intrinsic elements or the hex-color gate. `packages/ui` lacked several primitives needed to replace raw controls, and existing pages still contained bare anchors.

## Decision

- Every interactive control rendered by `apps/web/**` or `modules/**` comes from `@simplify-dev/ui`'s public entry point. Direct imports of `cmdk`, `@radix-ui/*`, or any third-party UI library outside `packages/ui/src/**` are forbidden.
- Add an ESLint `no-restricted-syntax` rule for `select`, `option`, `input`, `textarea`, `button`, `a`, `dialog`, `details`, and `summary` in app/module code, with `packages/ui/src/**` exempt. Design-system components may render the semantic element internally.
- Extend `packages/ui` additively with `ContextMenu`, `CommandPalette`, `Sidebar`, `Collapsible`, `Breadcrumb`, `ScrollArea`, `Drawer`, `EmptyState`, an optional Radix `Select`, and Button `icon`/`link` variants; each gets an export, README, and DOM test.
- Implement the hex-color gate so literal colors are confined to token source/generated output. Plain semantic elements in app code are limited to non-interactive content.

## Consequences

One accessible control vocabulary is mechanically enforced and third-party UI code cannot leak into pages. Lint/gate work and a markup sweep are required before hard failure, and missing primitives must be shipped before violations are promoted to errors. Published APIs are additive only.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
