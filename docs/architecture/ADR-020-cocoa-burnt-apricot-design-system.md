# ADR-020 — Cocoa / Burnt Apricot design system

- **Task/ADR:** T-003 / ADR-020
- **Status:** Accepted — user decision (2026-11-28); architect approved the landed diff.
- **Owners:** user decision; coordinator documentation
- **Source:** newly accepted contract from `.agents/reports/T-002-A-amendments.md`.

## Context

The redesign needs one dark-only visual direction with accessible derived colors, one control vocabulary, and restrained motion. Raw color values must remain centralized in the canonical token source rather than being duplicated in components.

## Decision

Adopt the Cocoa / Burnt Apricot visual direction as the canonical dark-only design system. Raw color values live only in `packages/tokens/src/source/tokens.json`; generated CSS/TS outputs are regenerated, never hand-edited. User-supplied roles: background `#171310`, surface `#211B17`, surface-raised `#2B231E`, surface-hover/overlay `#352A23`, foreground `#F3EAE2`, foreground-muted `#B9AA9D`, border-subtle `#49392F` (hairlines only), accent/focus `#E79A70`, foreground-on-accent `#171310`. User-approved accessibility-derived values: background-subtle `#1A1512`, foreground-subtle `#A29384`, border-strong `#8A7668`, accent-hover `#F0AC8A`, accent-pressed `#D4845E`, plus derived status colors and surfaces recorded in `.agents/reports/T-002-B.md`.

The sidebar is grouped, collapsible, and hover-reveal; group collapse uses the design-system `Collapsible`; context menus are Radix-backed inside `packages/ui`; mobile navigation uses `Drawer`. Every interactive control comes from `@simplify-dev/ui`; no native dropdown, select, or other native interactive control is permitted in `apps/web/**` or `modules/**`. CSS motion tokens drive micro-states; Motion for React is confined to `modules/app` orchestration and must honor `prefers-reduced-motion`. Dark-only is an explicit release scope; token roles remain theme-neutral and a future light theme is additive only.

## Consequences

Visual values have one source, components consume semantic roles through generated outputs, and token changes require regeneration rather than local edits. Dark-only is the shipped scope; a light theme is not available in this release and would be additive. Control and motion rules require mechanical enforcement before gate promotion.

## Contract note

This is a newly accepted contract, not a transcription of a deleted ADR. The decision text above is the exact clause supplied in `.agents/reports/T-002-A-amendments.md`.
