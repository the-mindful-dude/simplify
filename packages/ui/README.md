# @simplify-dev/ui

Accessible React design-system primitives built on semantic design tokens.

## Responsibilities

- `src/primitives/` — foundational controls and display primitives: Avatar, Badge, Button,
  Collapsible, EmptyState, Icon, InputField, ScrollArea, Select, Separator, Skeleton, Spinner, Text.
- `src/layouts/` — AutoGrid, Card, Container, SplitView, Stack.
- `src/overlays/` — CommandPalette, ContextMenu, Dialog, Drawer, DropdownMenu, Popover, Toast,
  Tooltip.
- `src/navigation/` — Breadcrumb, Link/NavLink, Sidebar, Tabs.
- `src/internal/` — non-exported implementation utilities, including CSS-only responsive visibility
  and the class-name helper.
- `dist/` — compiled JavaScript and type declarations plus CSS Modules copied from `src/` by
  `scripts/copy-css.mjs`; there is no separate `styles.css` package export.

## Boundaries

- Runtime dependencies are `@simplify-dev/tokens`, the Radix packages used by the interactive
  primitives, `cmdk` (CommandPalette) and `lucide-react` (Icon); React and React DOM are peer
  dependencies. The package does not depend on other `@simplify-dev/*` runtime packages.
- Must not import framework-independent logic packages, blocks, or the web application.
- Public exports are deliberate and come from `src/index.ts`; `internal/` and deep paths are never
  exported. Direct imports of `cmdk`, `@radix-ui/*` and `lucide-react` are confined to
  `packages/ui/src/**`. Consumers import the design-system wrappers from the package root.
- Components consume `var(--sd-*)` tokens, support controlled and uncontrolled state where
  meaningful, and treat accessibility as functionality.
- Sidebar is presentational only: it has no route knowledge. Navigation policy (`navConfig`, action
  definitions, workspace switching, context menus and command/mobile hosts) lives in `modules/app`.
- CSS Modules provide scoped styles; entry animations are disabled under
  `prefers-reduced-motion: reduce`.

## Status

F2 design-system foundation implemented. `src/index.ts` exports the primitives, layouts, overlays
and navigation components listed above. The F2 additions are Select, Popover, ContextMenu, Drawer
(Radix Dialog based), Sidebar, Collapsible, Breadcrumb, ScrollArea, CommandPalette (cmdk), Toast
(tones `info`/`success`/`warning`/`danger` with `data-tone` and a decorative tone icon), EmptyState
and Icon (curated Lucide allow-list). Button adds the `link` and `icon` variants and the `cta` size;
its `sm`/`md`/`lg`/`cta` sizes resolve to 32/40/48/52 px through `--sd-control-size-*`.

Public responsive types are re-exported from `src/types.ts`; no `internal/` path is exported. The
F2 primitives listed above (Select, Popover, ContextMenu, Drawer, Sidebar, Collapsible, Breadcrumb,
ScrollArea, CommandPalette, Toast, EmptyState and Icon) each have a per-directory `README.md`
covering their public API, accessibility behavior, state model and token dependencies.
