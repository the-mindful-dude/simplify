# Repository Source and Synchronization Contract

Status: MVP contract. GitHub adapter and automatic synchronization are tracked in [#17](https://github.com/the-mindful-dude/simplify/issues/17); extensible source and manifest resolution are tracked in [#15](https://github.com/the-mindful-dude/simplify/issues/15).

## Source of truth

For the MVP, GitHub is authoritative for repository source code, manifests and commit history. Simplify derives validated registry metadata, previews and immutable distribution artifacts from a linked repository and exact commit SHA.

The core asset contract remains provider-neutral. GitHub repository IDs, installation tokens, webhook payloads and API response shapes belong to the GitHub adapter.

## Link association

A repository link connects:
- A GitHub repository identity.
- A Simplify organization.
- A library/source record.
- The explicitly declared manifest paths.
- Authorized synchronization/release policy.
- Connection and last-synchronized status.

The link is created or approved by a Simplify organization member with permission to manage repository connections. GitHub authorization alone does not grant Simplify organization membership.

## Explicit manifest declarations

A repository must declare its Simplify assets through a root library manifest or an explicit set of manifest paths. Simplify reads only:
- The declared library manifest.
- The explicitly referenced asset manifests.
- Files declared by validated asset manifests, such as implementation, structured documentation and preview content.

Simplify does not recursively scan repository contents for unknown manifests. It does not infer asset categories from folders. It does not scan local server directories to build the production registry.

## Synchronization

Each synchronization is bound to an immutable commit SHA. The GitHub adapter reads declared content at that commit and passes normalized data into the registry validation pipeline.

Configured push events may update development synchronization state. Stable releases require an authorized tag/release or explicit publication operation and must pass all publication gates.

Synchronization is idempotent. Duplicate events must not create duplicate snapshots or releases. Out-of-order events must not move the active synchronized state backwards. Repository rename, transfer, deletion and permission revocation update connection state but do not rewrite existing immutable publication records.

## Security

- Verify webhook signatures.
- Validate repository and installation identity.
- Enforce Simplify organization authorization.
- Use least-privilege permissions and short-lived installation tokens.
- Treat all repository content as untrusted.
- Do not execute source, workflow or install scripts during ingestion.
- Bound file count, content size, fetch time and API concurrency.
- Record failures and permit safe retries.

## Test fixtures

Local filesystem fixtures may be used by unit tests or explicit local authoring tools. They must be injected and isolated. They are not an alternate production source of truth and must never be used as a fallback for registry discovery.
