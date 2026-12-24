# ADR-012 — Registry repository boundary and artifact layout

- **Status:** Accepted, amended by ADR-021 on 2026-12-21.
- **Original decision:** One canonical source-v1 path resolver and a server-only repository adapter.
- **Current scope:** Retain the source-v1 resolver only for isolated test fixtures and explicit local tooling; it is not the production registry source.

## Context

The original implementation introduced a checked-in local registry layout and a filesystem-backed web adapter. The product's MVP source-of-truth decision now requires GitHub-backed source resolution and explicitly prohibits production filesystem discovery.

## Decision

- The registry domain owns provider-neutral asset contracts, validation, dependency resolution and repository interfaces.
- Production registry ingestion reads from the GitHub source adapter at an exact commit SHA.
- A repository's root library manifest explicitly lists the asset manifests that may be ingested.
- The GitHub adapter reads only the declared manifest paths and the files declared by validated manifests.
- Production code must not recursively scan local filesystems or repository trees to discover assets.
- The checked-in `registry/` directory and `OnDiskRegistryRepository` may remain only as explicit test fixtures or local development tooling. They are never a production fallback for registry discovery, indexing or distribution.
- `modules/registry` owns frontend query/view contracts and consumes the registry API. It must not own production source discovery or filesystem access.
- Published artifacts are immutable derived outputs tied to repository identity, manifest path, exact commit SHA and integrity metadata. Their delivery does not depend on the source repository's current state.

## Consequences

The previous filesystem adapter is transitional implementation code, not the product's registry architecture. Removing it from the production path requires the remote API/source provider and fixture boundaries to be implemented and tested. Existing path-safety protections remain relevant to local authoring and installation, but they do not justify local registry discovery.
