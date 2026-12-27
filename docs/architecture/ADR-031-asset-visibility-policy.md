# ADR-031 — Explicit organization-owned asset visibility

- **Status:** Accepted — private-by-default policy, authorization, audit persistence and public immutable version reads implemented.
- **Related work:** [#19](https://github.com/the-mindful-dude/simplify/issues/19), [#21](https://github.com/the-mindful-dude/simplify/issues/21).

## Context

Immutable publication storage preserves source artifacts, but publication existence alone must not grant anonymous access. Public discovery and private organization-owned assets share the same underlying publication records. The platform therefore needs a separate mutable policy boundary that can expose or withdraw an asset without rewriting immutable versions.

A public publisher-qualified identity must also be unambiguous. Two organizations must not simultaneously expose different assets under the same publisher and asset ID.

## Decision

### Policy model

- Visibility is stored per organization and asset, not per version.
- New publication identities receive a `private` policy automatically.
- A visibility transition applies to every version of that asset.
- Publication metadata and files remain immutable; visibility changes do not update publication rows.
- A migration backfills all existing published assets as private.
- A partial unique database index on `(publisher, asset_id)` where visibility is `public` prevents public identity collisions while allowing private namespaces to coexist.
- Publication ingestion preserves the original publisher namespace across later versions of the same organization-owned asset.

### Authorization and audit

`PUT /v1/organizations/{organizationId}/assets/{assetId}/visibility` requires a verified bearer session and `assets.visibility.manage`. Only organization owners and admins receive this permission. Publishers, maintainers and members cannot expose or withdraw assets.

The PostgreSQL visibility update and its audit event are written in one transaction. Repeating the current visibility is idempotent and does not create a duplicate event. A missing asset returns not found. A public namespace collision returns `409 public_asset_identity_conflict`.

### Anonymous immutable distribution

- `GET /v1/public/assets/{publisher}/{assetId}` returns the latest public asset detail projection, including the manifest and integrity metadata but excluding source files and private repository provenance.
- `GET /v1/public/assets/{publisher}/{assetId}/versions` returns metadata-only public version history with bounded keyset pagination.
- `GET /v1/public/assets/{publisher}/{assetId}/versions/{version}` returns the exact persisted manifest and declared source files only when the asset's current policy is public.
- Anonymous responses exclude internal organization/user identifiers, GitHub account connection details and source repository provenance.
- Private and absent versions share the same `404 publication_not_found` response.
- Public requests are checked against the live PostgreSQL visibility policy. Responses use `Cache-Control: no-store`; shared caching is not enabled until visibility revocation can be propagated through a defined cache invalidation strategy.
- The endpoints do not yet provide public asset detail pages, global catalog search, publisher pages or preview delivery.

## Consequences

The platform can now make an explicitly selected asset public and serve its immutable versions without exposing organization internals or accidentally publishing every organization artifact. Visibility is auditable and revocable independently of version storage. Public catalog projections, preview delivery and cache validators remain separate follow-up work.
