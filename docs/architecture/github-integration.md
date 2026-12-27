# GitHub Integration Architecture

## Purpose

GitHub is the canonical MVP source for source code, manifests and history. Simplify owns asset identity, organization ownership, validation, discovery, preview, publication records, immutable distribution and installation.

The GitHub integration is connected to a Simplify organization through a GitHub account. Repositories are selected as source targets for individual publication operations; they are not persistent organization-owned connections.

## Organization account connection and identity

- A Simplify organization connects a GitHub account (user or GitHub organization) as its GitHub integration.
- The connection stores stable account identity and GitHub App installation/permission state.
- A user may authenticate through GitHub OAuth, but OAuth identity is not the organization integration.
- Simplify organization membership and roles authorize actions independently of GitHub permissions.
- A GitHub App installation grants technical repository access within its scope; it does not grant Simplify membership or publishing authority.
- The organization connection is the account context used to discover eligible repositories.

## Repository selection and publication source

- An authorized organization member selects a repository when initiating validation or publication.
- Repository selection does not create a permanent repository-to-organization link.
- A publication source records stable repository ID, owner/name snapshot, selected manifest paths, resolved commit SHA, optional release reference and actor.
- Every branch, tag or release reference is resolved once to an exact commit SHA; all subsequent reads use that SHA.
- The same repository may be used by multiple Simplify organizations only when each organization independently has a valid account/installation authorization and explicitly publishes under its own namespace.
- A repository may contain multiple independent assets declared by explicit manifests.

## Explicit repository declarations

A selected repository must declare its library and asset manifests through an explicit root manifest or configured manifest path set. Simplify reads only those declarations and the file paths referenced by validated manifests at a specific commit.

Production ingestion must not recursively scan repository trees for asset manifests, infer assets from folders or use local filesystem discovery. Unrelated application files in a repository are not assets.

## Events and triggers

The integration processes relevant GitHub events for:

- Installation creation, suspension, deletion and permission changes.
- Account and repository metadata changes used to refresh discovery information.
- Configured GitHub Release/tag events that explicitly initiate a publication workflow.
- Optional pull-request validation when enabled by organization policy.

Ordinary push events do not automatically synchronize development snapshots or publish assets. A push may update lightweight repository metadata only; it must not mutate registry asset state without an explicit configured operation.

Every publication is associated with an exact commit SHA. Duplicate webhook deliveries are idempotent. Out-of-order events must not move publication state backwards or replace an immutable version.

## Explicit publication

Studio, CLI and configured GitHub Actions invoke the same publication service. The service verifies organization permission, connected GitHub account context, GitHub App repository access, selected repository identity, manifest declarations and exact commit. It validates dependencies, compatibility, documentation, preview readiness and file integrity before creating an immutable publication.

A GitHub Release event is a trigger, not an authorization grant. It may publish only when an explicit organization configuration maps the repository/ref to an allowed publisher namespace and release policy.

Published releases retain provenance and immutable artifact content. Disconnecting the account or revoking installation access blocks future source reads and publication but does not erase or invalidate already published releases.

## Responsibilities

- **GitHub App:** account installation authorization, repository discovery, installation tokens and webhooks.
- **GitHub account connection service:** binds one connected GitHub account context to a Simplify organization.
- **GitHub source adapter:** reads explicit repository paths at an immutable commit and normalizes provider responses.
- **Publication service:** authorizes, validates, snapshots and records explicit publication operations.
- **Registry API:** coordinates public/private catalog state and immutable artifact retrieval.
- **Registry domain:** owns provider-neutral asset identity, dependency and version contracts.
- **CLI:** performs local authoring, validation, installation and authorized publication.

## Security

- Request least-privilege GitHub permissions.
- Keep private keys and installation tokens out of browser clients and logs.
- Verify webhook signatures and installation/account identity.
- Enforce Simplify organization permissions independently from GitHub permissions.
- Treat repository files and manifests as untrusted input.
- Never execute repository scripts during ingestion.
- Run previews in a separate, restricted environment.
- Make publishing operations idempotent and auditable.

## MVP and future providers

GitHub is the MVP provider and source of truth. The core registry remains provider-neutral so another source adapter can be added later without changing asset IDs, recipes or installation contracts.
