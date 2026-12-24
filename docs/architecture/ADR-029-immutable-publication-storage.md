# ADR-029 — Immutable publication records and PostgreSQL artifact storage

- **Status:** Accepted — implemented in the persistence layer.
- **Related work:** [#15](https://github.com/the-mindful-dude/simplify/issues/15), [#19](https://github.com/the-mindful-dude/simplify/issues/19).

## Context

Validated source bundles must become durable registry versions. A published version must remain readable after its GitHub account is disconnected, its installation is revoked, or its source repository becomes unavailable. Re-fetching GitHub at read time would violate that requirement and would make the registry dependent on mutable external access.

The GitHub source resolver allows up to 10 MB of declared source content and 500 file references, while the persistence boundary applies a stricter 10 MB total artifact ceiling that includes canonicalized manifest bytes and UTF-8 source files. Individual files are limited to 2 MB. This text-only, bounded MVP is small enough for a straightforward PostgreSQL-backed artifact store and avoids introducing an object-storage service before a real scale requirement exists. Binary payloads require a byte-oriented storage adapter and are not silently decoded as text.

## Decision

The persistence layer stores each published asset version in two related records:

- `asset_publications` stores organization ownership, asset identity and semantic version, publisher and actor, the GitHub account-connection identifier, repository identity snapshot, requested ref, immutable commit SHA, manifest path and validated manifest, publication timestamp, artifact integrity and aggregate size.
- `asset_publication_files` stores every source file's repository-relative path, UTF-8 content, SHA-256 integrity, byte size and stable position.

The database enforces a unique key on `(organization_id, asset_id, version)`. Publication insertion and all source-file writes happen in one transaction. A failed file write rolls back the version record as well.

For a version key that already exists:

- An identical artifact with the same repository identity and source commit returns the existing publication as an idempotent retry.
- Any different artifact or source commit returns a version conflict. Existing content is never replaced.

Before insertion, the persistence adapter independently checks source paths, file counts, per-file and aggregate byte limits, file digests, manifest identity and publisher consistency. It computes an aggregate SHA-256 digest from canonical manifest data and the sorted file path/integrity/size set.

Reads load the stored manifest and files from PostgreSQL only. They verify each file's size and digest and then verify the aggregate artifact size and digest. A mismatch fails the read rather than returning corrupted content.

Database triggers reject updates to publication metadata and source-file rows. Deletion is not exposed by this store; organization deletion remains the explicit ownership/cascade boundary. Repository/account provenance is copied into the publication row rather than held through a foreign key that could erase historical records when a GitHub connection changes.

## Consequences

- Published versions are independent of live GitHub availability.
- Concurrent retries are serialized by the unique version constraint and handled transactionally.
- The database package owns persistence mechanics only; it does not import GitHub SDK types or own asset schema validation.
- PostgreSQL is the MVP artifact store. A future object-storage adapter may move file bytes without changing the publication identity or read contract, but must preserve immutability and integrity semantics.
- Public API routing, authorization, catalog projection and cache policy remain separate work. The persistence store is not itself a public registry API.
