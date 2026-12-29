# @simplify-dev/registry

Provider-neutral registry schemas, asset validation, dependency resolution and registry client contracts.

## Responsibilities

- `schema/` — registry, asset, library, dependency, recipe composition and publication schema exports.
- `validation.ts` — validation of untrusted registry manifests and metadata.
- `resolver/` — dependency graph resolution, compatibility selection, conflict detection and installation plans.
- `artifact-resolver.ts` — safe path resolution for explicit local fixture/tooling use.
- `client/` — shared registry client contract, explicit local source-v1 transport, and hosted HTTP distribution client.

## Boundaries

- Depends on `@simplify-dev/schemas` only.
- Must not depend on GitHub, the CLI, web application, frontend modules or UI packages.
- Must not contain GitHub-specific concepts or SDK response types.
- Asset identity, dependency and version contracts remain provider-neutral.
- Production source access is performed through the hosted registry API and a GitHub source adapter owned by its integration boundary.
- No production code may discover assets by scanning a local filesystem or recursively walking repository trees.

## Current implementation

Schema validation, including conditional recipe composition and structured-documentation contracts, dependency resolution, the local source-v1 client and the hosted `RemoteRegistryClient` are implemented. `createRegistryClient` selects the HTTP transport only when its configured root is an absolute HTTP(S) URL; otherwise it preserves the explicit local source-v1 transport.

The hosted client consumes the public API at `/v1/public/assets`, exposes page-level catalog results with opaque cursors, and resolves unqualified identities across all required catalog pages before accepting a publisher. Repeated or malformed cursors fail closed instead of looping or silently selecting an arbitrary publisher. It validates returned asset manifests and retrieves immutable version payloads. It verifies each source file's UTF-8 byte size and SHA-256 digest, then verifies the canonical aggregate artifact digest and manifest-plus-source byte count before exposing any file to the installer. Responses are bounded to 12 MiB, artifacts to 10 MiB, files to 2 MiB, and file count to 500. Requests have a 15-second timeout, reject redirects, and do not fall back to local files after remote failures.

The hosted transport currently covers public assets. Private organization-scoped token exchange, publisher-aware dependency identity/version-range selection, full library/recipe distribution and cache validators remain separate work. The filesystem resolver/client remains available for explicit local authoring and isolated tests; it is not a production discovery fallback.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — common extensible asset contract and GitHub-backed source resolution.
- [#19](https://github.com/the-mindful-dude/simplify/issues/19) — hosted registry API and immutable distribution.
