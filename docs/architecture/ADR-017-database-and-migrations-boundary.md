# ADR-017 — Database and migrations boundary

- **Status:** Accepted; organization ownership amendment recorded by ADR-023 on 2026-12-21.
- **Scope retained:** Server-only persistence ownership, PostgreSQL/Drizzle boundaries and explicit migrations.
- **Scope superseded:** User-scoped workspace ownership.

## Context

Accounts, organization membership, organization GitHub account connections, publication source snapshots, immutable publication records, webhook delivery state and other durable platform data require persistence. The earlier local-only workspace contract and subsequent user-scoped workspace proposal do not represent the current organization-first product model.

## Decision

Create one private package, `@simplify-dev/database`, as the sole owner of PostgreSQL connection lifecycle, Drizzle schema, generated migrations and migration execution.

It must:

- Expose a narrow server-only interface.
- Own persistence tables and migrations for authentication, organizations, membership, organization GitHub account connections, publication source snapshots and immutable publication state and durable webhook delivery state.
- Avoid dependencies on `modules/*`, React, `next/*` and the registry asset model.
- Use explicit migration generation, review and application.
- Never auto-migrate at application startup.

Organizations are the primary ownership and authorization boundary. Users gain access through organization membership and roles. Organization-owned assets, libraries, recipes and publication records survive individual member departure.

A workspace may be introduced later as an optional container within an organization. It is not a required MVP tenant, is not user-scoped ownership and must not be used as an authorization boundary.

Authentication is owned by the auth module; its server-only adapter consumes the database package. GitHub App repository authorization remains distinct from end-user authentication.

## Consequences

Persistence models organization membership and permissions directly. The previous user-scoped workspace assumptions must not be carried into the production schema. Migration output must be reviewed, and authorization behavior must be tested for cross-organization access, revoked membership and role changes.
