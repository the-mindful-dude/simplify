# ADR-017 — Database and migrations boundary

- **Task/ADR:** T-003 / ADR-017
- **Status:** Accepted — user decision (2026-11-28); architect approved the landed diff.
- **Owners:** user decision; coordinator documentation
- **Source:** newly accepted contract from `.agents/reports/T-002-A-amendments.md`.

## Context

Auth tables, installation state, webhook delivery state, and workspaces need durable persistence. The previous local-only `Workspace` contract must be superseded by a user-scoped, authorized model when persistence lands, without making frontend modules own database concerns.

## Decision

Create one private package, `@simplify-dev/database`, as the sole owner of Postgres connection lifecycle, Drizzle schema, generated migrations, and migration execution. It depends only on database tooling and runtime drivers, exposes a narrow public entry point, and must not depend on `modules/*`, React, `next/*`, or the registry asset model. Migrations are generated and reviewed as artifacts and applied by an explicit manual command; applications must not auto-migrate at startup.

Auth tables are defined once in this package and consumed through the `modules/auth/server` adapter. Per user decision, workspaces become user-scoped and are persisted in this package with per-user authorization; the previous local-only `Workspace` contract is superseded once Phase P3 lands, while fixture-backed local workspaces remain permitted before then.

## Consequences

Schema and migration ownership have one boundary, startup behavior stays predictable, and workspace authorization becomes part of the persistence contract rather than a frontend convention. Migration output must be reviewed, and fixture-backed workspaces remain an explicit pre-P3 allowance rather than a shipped production policy.

## Contract note

This is a newly accepted contract, not a transcription of a deleted ADR. The decision text above is the exact clause supplied in `.agents/reports/T-002-A-amendments.md`.
