# @simplify-dev/module-registry

Private frontend registry domain module for the web application. It owns query keys/hooks, read models and pure registry view mapping. It is not a published package and is not `apps/registry-api`.

## Public API

The root entry is client-safe and exports:

- `RegistryRepository` — the read-only frontend port.
- Query keys, query options and hooks.
- Async-state and structured error mapping.
- Pure snapshot/view mappers and filtering helpers.
- View types for assets, libraries, filters and catalog state.

Deep imports are not supported. The root entry must not expose filesystem operations.

## Current server adapter

The current `./server` subpath exports `OnDiskRegistryRepository` and reads the checked-in local registry fixture. It is guarded by `server-only` and delegates local path safety and schema validation to `@simplify-dev/registry`.

This is transitional local development behavior. It is not the production source of truth and must not be used as a fallback when the hosted API or GitHub source is unavailable.

## Target production behavior

Production reads come from the hosted registry API. GitHub source ingestion is owned by the GitHub adapter and reads only explicitly declared manifest paths at an immutable commit. The frontend module consumes validated registry API data; it does not inspect local directories or call GitHub APIs directly.

## Boundaries

- Depends on `@simplify-dev/module-core`, `@simplify-dev/registry` contracts and `@tanstack/react-query`.
- No direct GitHub SDK, CLI, database, Better Auth server or filesystem source access.
- No UI components, route definitions or native interactive controls.
- Pure view mappers do not perform I/O or validation.
- Public and private access decisions are enforced by the API; client-side visibility is not authorization.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — asset contracts and source-provider boundary.
- [#19](https://github.com/the-mindful-dude/simplify/issues/19) — hosted registry API.
- [#22](https://github.com/the-mindful-dude/simplify/issues/22) — public registry experience.
