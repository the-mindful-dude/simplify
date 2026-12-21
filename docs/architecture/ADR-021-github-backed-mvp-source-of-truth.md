# ADR-021 — GitHub-backed MVP source of truth and explicit asset discovery

- **Status:** Accepted product decision.
- **Related work:** [#14](https://github.com/the-mindful-dude/simplify/issues/14), [#15](https://github.com/the-mindful-dude/simplify/issues/15), [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#19](https://github.com/the-mindful-dude/simplify/issues/19).

## Context

Simplify needs a reliable source for authored asset content and repository history during the MVP. GitHub is already the developer's normal source-control environment and provides immutable commit identities and repository authorization. The existing checked-in filesystem registry is useful as local fixture data, but cannot be the production source of truth.

The platform must avoid accidental ingestion of unrelated project files and must not make the registry depend on the server's local directory structure.

## Decision

For the MVP, GitHub is authoritative for source code, manifests and repository history. Simplify owns asset identity, organization ownership, discovery metadata, validation, preview, publication records, immutable distribution and installation.

Every repository source connection is explicitly linked to a Simplify organization and declares its library and asset manifest paths. Ingestion reads:
1. The declared root library manifest.
2. The asset manifests explicitly referenced by that manifest.
3. The files explicitly declared by validated asset manifests.

Every read is pinned to an exact commit SHA. The registry records the repository identity, manifest path, commit, validation result and content integrity for synchronized and published data.

Production registry discovery must never:
- Walk a local/server filesystem to find asset manifests.
- Recursively scan repository trees for arbitrary manifests.
- Infer installable assets from directory names.
- Treat a checked-in `registry/` directory as the hosted catalog.
- Fall back to local files when the GitHub/API source is unavailable.

A local filesystem registry adapter may remain for isolated tests or explicit local authoring tools. It must not be reachable as a production discovery or ingestion fallback.

GitHub-specific API shapes, installation tokens and webhook payloads remain inside the GitHub adapter. Registry contracts are provider-neutral so another source provider can be added later without changing asset identity or composition semantics.

## Consequences

Repository linking and explicit manifest declarations become prerequisites for production ingestion. Registry metadata and artifacts are derived from validated GitHub source and retain commit provenance. Existing filesystem-backed clients must be replaced or confined to fixture/tooling use before a public hosted registry is considered complete.
