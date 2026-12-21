# GitHub Integration Architecture

## Purpose

GitHub is the canonical MVP source for repository source code, manifests and history. Simplify owns asset identity, organization ownership, validation, discovery, preview, publication records, immutable distribution and installation.

The integration is an adapter around provider-neutral registry contracts. GitHub types and API responses must not leak into the asset domain.

## Identity and ownership

- A GitHub account is linked to a Simplify user.
- A Simplify organization owns organization assets, libraries, recipes and repository connections.
- Organization membership and roles authorize Simplify actions.
- A GitHub App installation authorizes repository access; it does not itself grant organization membership or publishing authority.
- Repository ID, owner/name, URL, default ref, installation association and connection status are tracked separately from asset identity.
- Repository link/unlink actions require an authorized organization member.

## Explicit repository declarations

A linked repository must declare its library and asset manifests through an explicit root manifest or configured manifest path set. Simplify reads only those declarations and the file paths referenced by validated manifests at a specific commit.

Production ingestion must not recursively scan repository trees for asset manifests, infer assets from folders or use local filesystem discovery. Unrelated application files in a repository are not assets.

## Events

The integration processes relevant GitHub events for:
- Configured-ref pushes for development synchronization.
- Tag and release events for stable publication candidates.
- Repository rename, transfer and deletion.
- GitHub App installation and permission changes.

Every source operation is associated with an exact commit SHA. Duplicate webhook deliveries are idempotent. Out-of-order events must not cause the registry to move backwards or replace an immutable stable version with an earlier commit.

## Synchronization and publication

Pushes synchronize declared assets as development state after validation. Stable releases require an authorized release marker or explicit publication request, a valid asset/library version, successful validation, declared files, dependency compatibility, structured documentation, preview readiness and integrity metadata.

A published version is immutable. A correction requires a new version. Published artifacts retain source provenance and remain retrievable even if the repository later becomes unavailable, subject to legal and security policy.

## Responsibilities

- **GitHub App:** repository authorization, installation tokens, repository discovery and webhooks.
- **GitHub Actions:** repeatable validation, development synchronization and stable release workflows.
- **GitHub source adapter:** reads explicit repository paths at an immutable commit and normalizes provider responses.
- **Registry API:** coordinates authorized publication, catalog state and artifact retrieval.
- **Registry domain:** owns provider-neutral asset identity, dependency and version contracts.
- **CLI:** performs local authoring, validation, installation and authorized publication.

## Security

- Request least-privilege GitHub permissions.
- Keep private keys and installation tokens out of browser clients and logs.
- Verify webhook signatures and repository/installation identity.
- Enforce Simplify organization permissions independently from GitHub permissions.
- Treat repository files and manifests as untrusted input.
- Never execute repository scripts during ingestion.
- Run previews in a separate, restricted environment.
- Make all publishing operations idempotent and auditable.

## MVP and future providers

GitHub is the MVP provider and source of truth. The core registry remains provider-neutral so another source adapter can be added later without changing asset IDs, recipes or installation contracts.
