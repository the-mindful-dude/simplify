# @simplify-dev/ui

Simplify's own platform UI and design-system package. It provides the primitives, layouts, navigation and overlays used to build the public website and authenticated Studio.

**This package is not a registry asset collection.** Its presence in the Simplify monorepo does not make its components published assets. Production registry ingestion must never scan or auto-discover this package.

## Responsibilities

- `src/primitives/` — accessible foundational controls and display primitives.
- `src/layouts/` — reusable platform layout primitives.
- `src/overlays/` — dialogs, drawers, menus, popovers, tooltips, toasts and command palette.
- `src/navigation/` — generic navigation primitives such as links, sidebar, breadcrumbs and tabs.
- `src/internal/` — private implementation utilities.
- `src/index.ts` — deliberate public API.

The package provides platform presentation and interaction primitives. It does not own registry domain models, asset publication, route policy, organization authorization or feature-specific business logic.

## Boundaries

- Runtime dependencies are limited to tokens and the selected UI engines used internally; React and React DOM are peer dependencies.
- Third-party UI engines are confined to this package. App and domain code imports the public Simplify UI wrappers.
- It must not import framework-independent logic packages, registry asset implementations or application routes.
- Components consume semantic `--sd-*` tokens and must not hardcode palette-specific values.
- Sidebar and navigation primitives remain presentation-only and have no route or registry knowledge.
- Feature-specific business logic belongs in domain/controller modules, not inside generic UI components.
- Public exports are deliberate. Internal paths are not exported.

## Registry separation

A separately authored UI component may be published as a registry asset, but it must have its own asset manifest, source declaration, documentation, preview and explicit publication intent. The platform's `@simplify-dev/ui` package is not automatically converted into such assets.

## Current implementation

The F2 design-system foundation is implemented, including primitives, layouts, overlays, navigation components, semantic tokens, accessible controls and reduced-motion behavior. These are components used by Simplify itself. This does not imply that a hosted registry or the public UI asset catalog has been populated with them.

## Tracking

- [#22](https://github.com/the-mindful-dude/simplify/issues/22) — public website and authenticated Studio.
- [#23](https://github.com/the-mindful-dude/simplify/issues/23) — multiple named platform themes.
- [#24](https://github.com/the-mindful-dude/simplify/issues/24) — enforce module and asset isolation.
