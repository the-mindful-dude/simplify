# @simplify-dev/github

GitHub integration adapter for account identity, GitHub App authorization, repository access, repository-link contracts and webhooks.

## Current implementation

The package currently contains:
- GitHub App configuration and client creation.
- Installation token creation and installation metadata retrieval.
- Listing repositories accessible to an installation.
- Reading repository metadata and the latest commit for a requested branch/ref.
- Authenticated GitHub user lookup.
- OAuth authorization URL construction and authorization-code exchange.
- Repository-link domain types, store ports and an in-memory implementation.
- Webhook event parsing, signature verification, idempotent delivery claims and normalized lifecycle events.
- A repository-link webhook adapter for unambiguous repository deletion/transfer status changes.

These are integration foundations. They do not yet form a complete organization-authorized, durable, automatic source synchronization and publication system.

## Intended responsibilities

- Link GitHub identities to Simplify user accounts through the auth boundary.
- Authorize selected repositories through GitHub App installations.
- Associate repositories with authorized Simplify organizations.
- Read declared library and asset manifests at exact commits.
- Synchronize explicitly declared assets after configured pushes.
- Coordinate stable publication from authorized release events.
- Handle repository rename, transfer, deletion and permission revocation.
- Preserve source commit and publication provenance.

## Boundaries

- GitHub API and webhook response types are normalized at this adapter boundary.
- The core asset model, registry schemas and recipes must not depend on GitHub SDK types.
- GitHub OAuth identity is separate from GitHub App installation authorization and Simplify organization membership.
- Installation tokens and private keys must never reach browser code or logs.
- Source ingestion reads only manifest-declared repository paths; it must not recursively scan repository trees.
- GitHub webhook handling does not itself publish stable releases. Publication requires the authorized registry publishing pipeline.
- No provider-specific details should leak into CLI installation logic or the public asset contract.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — provider-neutral asset/source contracts.
- [#17](https://github.com/the-mindful-dude/simplify/issues/17) — organization linking and automatic repository synchronization.
- [#21](https://github.com/the-mindful-dude/simplify/issues/21) — organization identity and authorization.
