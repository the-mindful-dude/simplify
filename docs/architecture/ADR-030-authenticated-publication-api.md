# ADR-030 — Authenticated explicit asset publication API

- **Status:** Accepted — initial single-asset endpoint implemented.
- **Related work:** [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#19](https://github.com/the-mindful-dude/simplify/issues/19), [#21](https://github.com/the-mindful-dude/simplify/issues/21).

## Context

The provider adapter can resolve a GitHub repository ref to an immutable commit and read manifest-declared files, while the persistence layer can atomically store an immutable version. These capabilities need a single application boundary that verifies the actor and organization permission before initiating source reads or writing publication state.

The browser or CLI must not submit source file contents as trusted publication input. GitHub remains the source of truth, and the server must resolve all content from the selected repository and immutable commit.

## Decision

The initial explicit publication endpoint is:

`POST /v1/organizations/{organizationId}/publications`

It requires a verified bearer session and the organization's `assets.publish` permission. The authenticated token subject supplies the publisher actor; a caller-supplied actor ID is never accepted.

The request body contains only:

- Organization GitHub account-connection ID.
- Stable GitHub repository ID.
- Repository owner and name.
- Requested branch, tag or commit ref.
- One explicit asset manifest path.

The workflow verifies the active organization GitHub account connection and selected repository identity, resolves the requested ref to an immutable commit SHA, validates the manifest and reads only its declared source files at that SHA. It then passes the resulting candidate to the PostgreSQL publication store.

One asset manifest is accepted per request. This keeps the atomic publication boundary aligned with the unique organization/asset/version key. Multi-asset release orchestration must define batch-level rollback and conflict semantics before it is exposed as one request.

The endpoint returns:

- `201` for a newly persisted version.
- `200` for an identical idempotent retry.
- `409` when the same organization/asset/version already contains different content.
- Authorization, source validation and availability errors without returning source contents or GitHub credentials.

Publication responses are private and non-cacheable. Public anonymous asset/version reads are a separate API surface and are not implied by this endpoint.

## Consequences

Studio, CLI and configured GitHub Actions can share one explicit server-side publication workflow without reimplementing GitHub source validation or persistence. The HTTP layer owns authentication, organization authorization, request validation and response projection; the workflow owns orchestration; the GitHub adapter owns source resolution; the persistence adapter owns transactional immutability.
