# @simplify-dev/database

Private PostgreSQL persistence boundary for Simplify.

## Responsibilities

- Owns the PostgreSQL connection lifecycle and Drizzle schema.
- Owns explicit, reviewed database migrations.
- Provides server-only persistence adapters for organization membership and account-directory projections, GitHub account connections, webhook delivery claims, and immutable asset publication records with source-file artifacts.
- Keeps domain packages independent of PostgreSQL and transaction implementation details.

The package has no browser entry point. Server consumers must import @simplify-dev/database/server.

## Local development

Set DATABASE_URL to a PostgreSQL connection string, then run:

    pnpm --filter @simplify-dev/database db:generate
    pnpm --filter @simplify-dev/database db:migrate
    pnpm --filter @simplify-dev/database test

Migrations are explicit. Application startup never runs migrations automatically. Review generated SQL and snapshots before committing them.

Published asset versions are stored with their validated manifest, UTF-8 text source files, per-file SHA-256 digests, aggregate artifact integrity, immutable GitHub commit provenance and organization ownership. The persistence ceiling is 10 MB for the complete artifact, including canonicalized manifest bytes and all source files; each source file is limited to 2 MB and each publication to 500 files. Binary asset payloads require a future byte-oriented artifact adapter rather than being coerced into text. The version key is unique per organization/asset/version: identical retries return the existing record, while different content for an existing version returns a conflict. Database triggers reject updates to publication metadata and stored files. Retrieval verifies file and aggregate integrity without contacting GitHub; organization deletion remains the explicit cascade boundary. Each organization/asset has a separate mutable visibility policy that defaults to private, is changed only through the authorized registry API, and records each transition in an append-only visibility event stream. A partial unique index prevents two organizations from exposing the same publisher-qualified asset identity publicly. Visibility changes never mutate immutable version records. The public catalog query is a derived projection over the latest immutable version of each explicitly public asset. It supports case-insensitive matching against asset ID, name, description and publisher, exact category/publisher filters and stable keyset pagination. It returns manifest metadata only; source files and private provenance are not part of catalog rows.

The integration tests skip when DATABASE_URL is absent. The Persistence Integration GitHub Actions workflow provisions PostgreSQL, verifies that committed migrations match the Drizzle schema, applies migrations explicitly, type-checks persistence packages and runs the integration suite against a real database.
