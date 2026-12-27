# @simplify-dev/github

GitHub integration adapter for external account identity, organization-level GitHub account connections, GitHub App authorization, repository discovery and webhooks.

## Current implementation

The package currently contains:

- GitHub App configuration and client creation.
- Installation token creation and installation metadata retrieval.
- Listing repositories accessible to an installation.
- Reading repository metadata and the latest commit for a requested branch/ref.
- Authenticated GitHub user lookup.
- OAuth authorization URL construction and authorization-code exchange.
- Organization GitHub account connection service with an injected persistence port and an in-memory test adapter.
- Publication-scoped repository/ref resolution, immutable commit snapshots and explicit manifest reads pinned to the resolved commit.
- Existing repository-link domain types, store ports and an in-memory implementation remain legacy compatibility code; they are not used by the new account-connection or publication-source services.
- Webhook event parsing, signature verification, retryable delivery claims with five-minute processing leases, completed-delivery deduplication and normalized lifecycle events.
- An installation lifecycle adapter that propagates suspend, deletion and revalidated unsuspend events to every organization using the installation; disconnected organizations remain disconnected.
- Stable release-candidate classification limited to tag creation and published, non-draft, non-prerelease releases.

The account-connection and publication-source services now provide the provider-layer lifecycle and immutable source-resolution primitives. The webhook delivery port requires atomic claims, retryable failures and stale-claim reclamation; the in-memory implementation is for tests/local development only. Production persistence, durable webhook wiring, Simplify organization permission enforcement, HTTP/Studio/CLI orchestration, artifact building and publication records remain application-level work.

## Intended responsibilities

- Link GitHub OAuth identities to Simplify users through the auth boundary.
- Connect a GitHub account to a Simplify organization as its GitHub integration.
- Discover repositories through the connected account and authorized GitHub App installations.
- Select repositories per validation or publication operation; do not create permanent repository-to-organization links.
- Read declared library and asset manifests at exact immutable commits.
- Coordinate explicit publication from Studio, CLI or configured GitHub Actions.
- Process GitHub Release/tag events only when an explicit organization publication configuration enables them.
- Handle account disconnect, installation revocation and repository metadata changes without rewriting old publication provenance.
- Preserve source commit and publication provenance.

## Boundaries

- GitHub API and webhook response types are normalized at this adapter boundary.
- The core asset model, registry schemas and recipes must not depend on GitHub SDK types.
- GitHub OAuth identity, organization GitHub account connection, GitHub App installation authorization and Simplify organization membership are separate concepts.
- Installation tokens and private keys must never reach browser code or logs.
- Source ingestion reads only manifest-declared repository paths; it must not recursively scan repository trees.
- Ordinary push webhooks do not synchronize registry assets. Release webhooks may trigger the authorized publication pipeline only under explicit organization policy.
- No provider-specific details should leak into CLI installation logic or the public asset contract.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — provider-neutral asset/source contracts.
- [#17](https://github.com/the-mindful-dude/simplify/issues/17) — organization GitHub account integration and explicit publishing.
- [#21](https://github.com/the-mindful-dude/simplify/issues/21) — organization identity and authorization.
