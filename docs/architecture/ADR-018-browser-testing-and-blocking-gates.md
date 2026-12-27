# ADR-018 — Browser testing and blocking gates

- **Task/ADR:** T-003 / ADR-018
- **Status:** Accepted — user decision (2026-11-28); architect approved the landed diff.
- **Owners:** user decision; coordinator documentation
- **Source:** newly accepted contract from `.agents/reports/T-002-A-amendments.md`.

## Context

Vitest already covers unit, component, and integration behavior, but browser interaction, responsive behavior, and visual output need a separate approved layer. Native-control, hex-color, and boundary checks currently exist in report-only mode because rule coverage and existing violations remain.

## Decision

Vitest remains the general unit/component/integration test runner. Playwright is approved only for browser interaction, responsive behavior, and visual regression snapshots. Missing snapshots fail the run. Native-control and token rules in `eslint.config.mjs` and architecture boundary checks become blocking only after the rule coverage and existing violations are corrected. CI and local development must use the same strict gate mode. Design-system `Link`/`NavLink`, `Select`, and overlay primitives replace raw app-level controls before native-control promotion.

## Consequences

Browser and visual verification gains an explicit tool without replacing Vitest. Gates cannot support completion claims while advisory, and missing snapshots are failures rather than silent gaps. Promotion to blocking requires a clean corrected baseline in both local and CI environments.

## Contract note

This is a newly accepted contract, not a transcription of a deleted ADR. The decision text above is the exact clause supplied in `.agents/reports/T-002-A-amendments.md`.
