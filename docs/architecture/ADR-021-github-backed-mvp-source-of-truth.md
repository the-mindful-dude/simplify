# ADR-021 — GitHub-backed MVP source of truth and explicit asset discovery

- **Status:** Accepted product decision.
- **Related work:** [#14](https://github.com/the-mindful-dude/simplify/issues/14), [#15](https://github.com/the-mindful-dude/simplify/issues/15), [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#19](https://github.com/the-mindful-dude/simplify/issues/19).

## Context

Simplify needs a reliable source for authored asset content and repository history during the MVP. GitHub provides immutable commit identities and repository authorization. The checked-in filesystem registry is fixture data, not the production source of truth.

The platform must distinguish an organization's GitHub account integration from the repositories used as sources for individual releases. Treating every repository as permanently linked to an organization creates an inaccurate ownership model and makes publishing history dependent on mutable repository connections.

## Decision

GitHub is authoritative for source code, manifests and repository history. Simplify owns asset identity, organization ownership, discovery metadata, validation, preview, publication records, immutable distribution and installation.

Each Simplify organization connects a GitHub account as its GitHub integration. The connection provides an account context for repository discovery and GitHub App authorization. It is not a repository link and does not mean every accessible repository belongs to the Simplify organization.

Repositories are selected per validation or publication operation. Each publication records the stable GitHub repository ID, owner/name snapshot, explicit manifest path(s), exact resolved commit SHA, optional tag/release reference, actor and integrity metadata. A mutable ref is resolved once; all content reads use the immutable SHA.

Publishing is explicit and authorized. Studio, CLI or a configured GitHub Actions workflow may request publication. A GitHub Release event may trigger the same operation only when an explicit organization-level publication configuration permits it. Ordinary pushes do not automatically synchronize registry assets or mutate development state.

Production ingestion reads:

1. The declared root library manifest.
2. Asset manifests explicitly referenced by that manifest.
3. Files explicitly declared by validated asset manifests.

Every read is pinned to an exact commit SHA. Production registry discovery must never walk a local/server filesystem, recursively scan repository trees for arbitrary manifests, infer assets from directory names, treat the checked-in registry directory as the hosted catalog or fall back to local files when GitHub is unavailable.

A local filesystem registry adapter may remain for isolated tests or explicit local authoring tools. It must not be reachable as a production discovery or ingestion fallback.

GitHub-specific API shapes, installation tokens and webhook payloads remain inside the GitHub adapter. Registry contracts are provider-neutral.

## Consequences

Organization persistence must model the GitHub account connection separately from repository selection and publication provenance. Publication records remain immutable and self-contained enough to retrieve already published artifacts after account disconnection, repository transfer or permission revocation, subject to legal and security requirements.

Repository selection, explicit manifests and exact commit resolution are prerequisites for publication. Push webhooks are not a default registry synchronization mechanism. Existing repository-link and push-synchronization assumptions must be removed from APIs, database models, UI and issue acceptance criteria.
