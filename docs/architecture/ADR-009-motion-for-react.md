# ADR-009 — Motion for React for orchestrated UI motion only

- **Task/ADR:** T-003 / ADR-009
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-009-motion-for-react.md`.

## Context

The token system already defined duration/easing tokens and reduced-motion handling; the shipped UI was CSS-only. The user required a collapsible sidebar with hover animation and approved Motion for React only through an ADR.

## Decision

- Approve Motion for React as an optional, isolated capability for orchestrated motion such as command-palette enter/exit and shell transitions.
- Sidebar hover and collapse use CSS transitions driven by `--sd-motion-*` tokens plus `prefers-reduced-motion`; Motion is not the sidebar mechanism.
- Motion is confined to `modules/app` (or a later deliberate `@simplify-dev/ui/motion` subpath after an amendment). Domains and pages consume shared presets and a reduced-motion guard, not the Motion package directly.
- All Motion usage must honor reduced motion, avoid blocking interaction, and be dynamically loaded where optional. CSS custom properties remain authoritative for values.

## Consequences

Orchestrated surfaces gain richer feedback while hover/collapse paths remain lightweight. The dependency adds bundle surface, so boundary checks must keep Motion out of core, domains, published UI, and `apps/registry-api`, and reduced-motion tests are mandatory per surface.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
