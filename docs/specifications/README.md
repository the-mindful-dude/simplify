# Registry Specifications

This directory defines the public contracts for Simplify assets, recipes, libraries, GitHub account connections, publication sources, previews, versioning and installation.

| Document                                                      | Contract                                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [Asset Manifest](./asset-manifest.md)                         | Common asset identity, kinds, targets, dependencies, content, installation, documentation, preview and provenance. |
| [Library Manifest](./library-manifest.md)                     | Explicit repository declaration of assets and manifest paths.                                                      |
| [Recipe Manifest](./recipe-manifest.md)                       | Compositions of independent assets and structured recipe documentation.                                            |
| [Dependency Model](./dependency-model.md)                     | Registry and external package dependencies, versions and compatibility.                                            |
| [Installation Metadata](./installation-metadata.md)           | Package/source/hybrid modes, environment, setup and safe configuration.                                            |
| [Preview Contract](./preview-contract.md)                     | Type-appropriate previews, immutable version binding and isolation requirements.                                   |
| [Repository Source](./repository-source.md)                   | GitHub-backed MVP source, publication-scoped repository selection and explicit manifest declarations.              |
| [GitHub Account Connection](./github-account-connection.md)   | Organization-level GitHub account integration, lifecycle, repository discovery and release provenance.             |
| [Organization Model](./organization-model.md)                 | Organization ownership, membership, roles, GitHub account connection and authorization.                            |
| [Public API](./public-api.md)                                 | Shared versioned API contract for public discovery, private assets, publishing and artifacts.                      |
| [Versioning and Publication](./versioning-and-publication.md) | Development snapshots, stable releases, provenance and immutable artifacts.                                        |
| [Project Configuration](./project-configuration.md)           | Consuming-project configuration.                                                                                   |
| [Registry Index](./registry-index.md)                         | Mutable discovery projection derived from validated GitHub-backed publications.                                    |

## Schema ownership

Canonical schema objects and TypeScript types live in `schemas/src` and are published through `@simplify-dev/schemas`. Runtime validation belongs at trusted domain boundaries and is provided by `@simplify-dev/registry` and the relevant ingestion adapters.

The specifications describe target public contracts. Where the current schema implementation has not caught up with a target contract, the document identifies that gap and its tracking issue. Do not treat a specification update as evidence that the corresponding runtime behavior is already implemented.

## Validation and source rules

- Validate external manifests and repository content at ingestion boundaries.
- GitHub is the MVP source of truth for repository source code, manifests and history.
- Production ingestion reads only explicitly declared repository paths at an exact commit SHA.
- Never recursively scan repository trees or local filesystems to discover production assets.
- Local filesystem fixtures are limited to explicit test/local-tooling contexts.
- Keep GitHub API types out of provider-neutral asset and recipe schemas.
- Validation errors must be actionable and must not disclose secrets, credentials or local filesystem paths.
