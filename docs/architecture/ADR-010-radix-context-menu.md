# ADR-010 — Radix Context Menu for keyboard-accessible item actions

- **Task/ADR:** T-003 / ADR-010
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-010-radix-context-menu.md`.

## Context

Radix UI is the locked headless foundation, but `packages/ui` had no context-menu primitive. The sidebar requires keyboard-accessible item context menus with right-click, ContextMenu key, focus management, and Escape behavior that must not be hand-rolled or duplicated in DropdownMenu.

## Decision

- Add `@radix-ui/react-context-menu` to `packages/ui` and expose one `ContextMenu` compound component matching the existing DropdownMenu API shape.
- `packages/ui` owns the primitive, CSS Module, keyboard/focus/accessibility tests, and README. `modules/app` owns sidebar action definitions as data shared with any overflow dropdown.
- Styling uses only `var(--sd-*)` tokens; `"use client"` is limited to the interactive entry module.
- Do not create a second generic menu system or competing headless menu library.

## Consequences

Keyboard and right-click actions have one accessible implementation and action definitions are declared once. A new Radix dependency must be maintained, styling must stay consistent with DropdownMenu, and keyboard/focus tests are required.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
