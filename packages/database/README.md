# @simplify-dev/database

Private PostgreSQL persistence boundary for Simplify.

## Responsibilities

- Owns the PostgreSQL connection lifecycle and Drizzle schema.
- Owns explicit, reviewed database migrations.
- Provides server-only persistence adapters for organization membership and account-directory projections, GitHub account connections and webhook delivery claims.
- Keeps domain packages independent of PostgreSQL and transaction implementation details.

The package has no browser entry point. Server consumers must import @simplify-dev/database/server.

## Local development

Set DATABASE_URL to a PostgreSQL connection string, then run:

    pnpm --filter @simplify-dev/database db:generate
    pnpm --filter @simplify-dev/database db:migrate
    pnpm --filter @simplify-dev/database test

Migrations are explicit. Application startup never runs migrations automatically. Review generated SQL and snapshots before committing them.

The integration tests skip when DATABASE_URL is absent. The Persistence Integration GitHub Actions workflow provisions PostgreSQL, verifies that committed migrations match the Drizzle schema, applies migrations explicitly, type-checks persistence packages and runs the integration suite against a real database.
