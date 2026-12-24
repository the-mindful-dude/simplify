# @simplify-dev/module-app

Private frontend application-shell module. It owns the authenticated Studio shell, organization-aware navigation composition, sidebar state and command/mobile navigation hosts. Organization GitHub account settings and publication history are separate Studio domains; the shell does not own their integration logic. It is not a published package or registry asset.

## Current implementation

The module currently provides:

- `AppShell` and `AppSidebar`.
- Declarative navigation groups and route-active matching.
- Sidebar collapse and mobile drawer behavior.
- Keyboard-accessible item context actions.
- A command-palette host.
- A fixture-backed workspace selector persisted as a browser preference.

The current workspace fixtures are local UI scaffolding. They do not represent authenticated organizations, membership, permission checks or production tenancy.

## Target Studio behavior

The authenticated Studio uses organization context. Organization membership and authorization are loaded from server/API contracts. A client-side preference may remember the last selected organization, but cannot grant or imply access. GitHub account connection management belongs to organization settings; repository discovery and selection belong to publication flows. Do not present repositories as permanently connected to the organization.

Public website routes use a separate public layout and must not be wrapped in `AppShell`. The module must not own public landing-page navigation or registry-specific business rules.

## Boundaries

- Depends on `@simplify-dev/module-core`, `@simplify-dev/ui` and approved UI libraries only.
- Receives domain navigation contributions as plain data through the application composition root.
- Must not import registry, GitHub, auth server, database or API implementation internals.
- `packages/ui` owns generic presentational primitives; this module owns Studio shell and navigation policy.
- Organization selection is a UI concern; server-side organization authorization is owned by the relevant auth/domain/API boundaries.

## Tracking

- [#21](https://github.com/the-mindful-dude/simplify/issues/21) — organization identity and authorization.
- [#22](https://github.com/the-mindful-dude/simplify/issues/22) — public discovery and authenticated Studio.
- [#24](https://github.com/the-mindful-dude/simplify/issues/24) — enforce module ownership and dependency boundaries.
