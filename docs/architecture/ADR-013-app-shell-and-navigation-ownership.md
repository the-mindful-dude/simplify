# ADR-013 — Application shell, navigation, and sidebar ownership

- **Task/ADR:** T-003 / ADR-013
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-013-app-shell-and-navigation-ownership.md`.

## Context

The web app had only a global header and no application shell, sidebar, or route-group layout. `packages/ui` lacked the presentational primitives needed for a collapsible sidebar. Global navigation policy must not be duplicated across pages or absorbed into a published UI package.

## Decision

- `modules/app` owns `AppShell`, `AppSidebar`, `navConfig`, the workspace-switcher data contract, `useSidebarState`, sidebar action definitions, and `CommandPaletteHost`.
- `packages/ui` owns generic presentational primitives (`Sidebar`, `Collapsible`, `ContextMenu`, `Breadcrumb`, `ScrollArea`, `Drawer`, `Tooltip`) with no route knowledge, repository calls, or feature flags.
- Domain modules contribute `NavContribution[]` data through the composition root; they never export sidebar components or import `modules/app`.
- `apps/web` owns only route files and composition. One `navConfig` and one action set exist; no page defines a sidebar or duplicate nav state.
- Sidebar hover/collapse uses CSS `--sd-motion-*` tokens and `prefers-reduced-motion`; Motion for React is limited to orchestrated shell transitions in `modules/app`. Mobile navigation uses the UI `Drawer` primitive and context menus use the single `ContextMenu` primitive.

## Consequences

Navigation has one source of truth and third-party/keyboard behavior is isolated from published UI. New primitives and one real module are required, and route data must be wired once in the composition root. Existing header/browser behavior is preserved during migration.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
