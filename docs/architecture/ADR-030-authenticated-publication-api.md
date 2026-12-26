# ADR-030 — Authenticated explicit asset publication API

- **Status:** Accepted — explicit publication and organization-authorized immutable version retrieval implemented.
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

### Private publication history

The API exposes organization-scoped publication history through
`GET /v1/organizations/{organizationId}/publications?assetId={assetId}&limit={limit}&cursor={cursor}`.
The route requires `private_assets.read` and returns metadata-only summaries,
never source file bodies. PostgreSQL uses keyset pagination ordered by
`published_at DESC, id DESC`; the cursor carries both values so equal timestamps
cannot skip or repeat rows. Page sizes are bounded to 1–50 (default 20), and the
query always includes both organization and asset identity.

The HTTP cursor is opaque base64url JSON with strict shape, timestamp and length
validation. History responses use `private, no-store` and `Vary: Authorization`.
This endpoint does not imply public visibility.

### Private immutable version reads

An exact published version can be retrieved through:

`GET /v1/organizations/{organizationId}/publications/{assetId}/{version}`

The route requires a verified bearer session and `private_assets.read` for the
requested organization. It reads the stored PostgreSQL artifact, including its
validated manifest, provenance, integrity metadata and ordered source files. The
database adapter verifies file and aggregate integrity before returning content.
The API never falls back to GitHub when a stored version is missing.

The endpoint deliberately uses `private, no-store` caching and returns a uniform
not-found response for an absent organization-scoped version. It does not make
publications anonymous or implicitly public. Public visibility requires a separate
explicit publication policy and migration; until that policy exists, all stored
publication reads remain organization-authorized.

## Consequences

Studio, CLI and configured GitHub Actions can share one explicit server-side publication workflow without reimplementing GitHub source validation or persistence. The HTTP layer owns authentication, organization authorization, request validation and response projection; the workflow owns orchestration; the GitHub adapter owns source resolution; the persistence adapter owns transactional immutability.
