# Repository Source and Publication Contract

Status: MVP contract. GitHub account integration and publishing are tracked in [#17](https://github.com/the-mindful-dude/simplify/issues/17); extensible source and manifest resolution are tracked in [#15](https://github.com/the-mindful-dude/simplify/issues/15).

## Source of truth

For the MVP, GitHub is authoritative for source code, manifests and commit history. Simplify derives validated registry metadata, previews and immutable distribution artifacts from an explicitly selected repository and exact commit SHA.

The core asset contract remains provider-neutral. GitHub repository IDs, installation tokens, webhook payloads and API response shapes belong to the GitHub adapter.

## Organization account connection

Each Simplify organization connects a GitHub account (user or GitHub organization) as its GitHub integration. This connection is used to discover repositories and establish the account context for GitHub App authorization.

The organization connection stores stable GitHub account identity, installation metadata, granted permissions, connection state and audit information. It is not a permanent association with a particular repository.

User OAuth identity, Simplify organization membership, the organization's GitHub account connection and GitHub App installation authorization are separate concepts. All applicable checks must pass before a publication source can be read.

## Repository source selection

An authorized organization member selects a repository for a validation or publication operation. The selection records:

- The owning Simplify organization and its GitHub account connection.
- Stable GitHub repository ID and owner/name/URL snapshot.
- Requested branch, tag or release reference.
- Resolved immutable commit SHA.
- Explicit root library manifest path or asset manifest path set.
- Optional release marker and publication policy.
- Initiating actor and authorization decision.

Repository selection is not a permanent organization/repository link. Do not create repository-link records as the organization's primary GitHub integration. The same repository may be used for many publications; each publication retains its own immutable source snapshot.

## Explicit manifest declarations

A selected repository must declare its Simplify assets through a root library manifest or an explicit set of manifest paths. Simplify reads only:

- The declared library manifest.
- The explicitly referenced asset manifests.
- Files declared by validated asset manifests, such as implementation, structured documentation and preview content.

Simplify does not recursively scan repository contents for unknown manifests. It does not infer asset categories from folders. It does not scan local server directories to build the production registry.

## Explicit publication

Studio, CLI and configured GitHub Actions invoke the same authorized publication pipeline. A branch, tag or release reference is resolved once to a commit SHA. Every manifest and file read is pinned to that SHA.

Ordinary pushes do not automatically synchronize assets or mutate development snapshots. A GitHub Release/tag event may initiate publication only when an explicit organization configuration enables that repository/ref and publication policy. The event does not bypass organization authorization or validation.

Publication is idempotent and immutable. A repeated request for the same version and same source content returns the existing result; a conflicting content payload is rejected. Corrections require a new version.

## Security and lifecycle

- Verify webhook signatures before accepting event-triggered publication requests.
- Validate installation and repository identity against the organization's connected GitHub account.
- Enforce Simplify organization authorization independently.
- Use least-privilege permissions and short-lived installation tokens.
- Treat all repository content as untrusted.
- Do not execute source, workflow or install scripts during ingestion.
- Bound file count, content size, fetch time and API concurrency.
- Record failures and permit safe retries.
- Account disconnection or installation revocation blocks future source reads and publications.
- Previously published artifacts and provenance remain available according to Simplify visibility and legal/security policy.

## Test fixtures

Local filesystem fixtures may be used by unit tests or explicit local authoring tools. They must be injected and isolated. They are not an alternate production source of truth and must never be used as a fallback for registry discovery.

## Provider-neutral source adapter contract

Publication orchestration depends on the shared `RepositorySourceProvider<TContext>`
contract exported by `@simplify-dev/schemas`. A provider supplies an opaque
authorization context and implements three operations:

- `resolveRevision` validates the selected repository identity and resolves a
  mutable branch, tag or ref exactly once to a commit SHA.
- `verifyRepository` revalidates the captured repository identity once before
  a batch of reads.
- `readFile` reads one explicit relative path from that verified repository at
  the captured commit SHA. It must not silently resolve the mutable ref again.

The contract exposes only normalized repository identity, requested ref,
immutable commit SHA and file content. Provider credentials, account IDs,
installation tokens and API response objects remain inside the adapter.
The GitHub App implementation is provided by
`createGitHubRepositorySourceProvider` in `@simplify-dev/github`. The publication
service retains organization authorization and account-connection checks;
the adapter owns GitHub repository identity verification and immutable reads.
The identity check runs once per read batch rather than once per file, avoiding
unnecessary GitHub API calls while retaining repository-transfer protection.
