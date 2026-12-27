# @simplify-dev/server-persistence

Private server composition boundary for durable PostgreSQL adapters.

This package composes persistence ports from the organizations and GitHub packages with the PostgreSQL implementation in @simplify-dev/database. Domain/provider packages remain independent of database implementation details, and application entry points do not import database clients directly.

Import only the server subpath. Migrations remain explicit and are never applied during application startup.

The server composition boundary also exposes the immutable publication store. It persists validated asset manifests and source files, preserves organization and GitHub commit provenance, enforces idempotent version creation, and verifies stored artifact integrity on retrieval. Application workflows depend on this server-only adapter rather than importing the database package directly.
