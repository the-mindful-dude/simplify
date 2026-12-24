# ADR-011 — cmdk command palette behind a design-system wrapper

- **Task/ADR:** T-003 / ADR-011
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-011-cmdk-command-palette.md`.

## Context

No command palette or cmdk dependency existed, and `packages/ui` had no command primitive. The user approved cmdk with an ADR and forbade bare native controls. A palette must isolate the third-party engine, avoid becoming a second navigation source of truth, and preserve keyboard, focus, and reduced-motion behavior.

## Decision

- Approve cmdk as the command-palette engine; add it to `packages/ui` and expose one `CommandPalette` compound component composed with Radix `Dialog` for modality and focus trap.
- `packages/ui` owns the wrapper, styling, tests, and README; pages and domain modules must not import cmdk directly.
- `modules/app` owns the command registry data, but it must not import domain modules. `apps/web` composes registry-derived commands as data and passes them to `CommandPaletteHost`.
- Search/filter behavior uses real registry query data; fixtures are test-only. Motion uses the ADR-009 preset/guard, styling uses `var(--sd-*)` tokens, and no locked decision is overturned.

## Consequences

There is one accessible palette, one command registry, real data, and isolated third-party code. The dependency and wrapper must be maintained, command contributions must be defined once, and tests must cover keyboard navigation, focus restore, reduced motion, and the real data source.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
