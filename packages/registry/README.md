# @simplify-dev/registry

Provider-neutral registry schemas, asset validation, dependency resolution and registry client contracts.

## Responsibilities

- `schema/` — registry, asset, library, dependency and publication schema exports.
- `validation.ts` — validation of untrusted registry manifests and metadata.
- `resolver/` — dependency graph resolution, compatibility selection, conflict detection and installation plans.
- `artifact-resolver.ts` — safe path resolution for explicit local fixture/tooling use.
- `client/` — current filesystem-backed client implementation; this is transitional and must not be the production hosted registry transport.

## Boundaries

- Depends on `@simplify-dev/schemas` only.
- Must not depend on GitHub, the CLI, web application, frontend modules or UI packages.
- Must not contain GitHub-specific concepts or SDK response types.
- Asset identity, dependency and version contracts remain provider-neutral.
- Production source access is performed through the hosted registry API and a GitHub source adapter owned by its integration boundary.
- No production code may discover assets by scanning a local filesystem or recursively walking repository trees.

## Current implementation

Schema validation, the dependency resolver and the local filesystem-backed registry client exist. The current client is not a hosted remote registry client and must not be treated as the production source of truth.

The filesystem resolver/client may remain available for explicit local tooling and isolated tests. Production discovery reads manifest-declared GitHub paths at an exact commit and consumes validated metadata through the registry API.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — common extensible asset contract and GitHub-backed source resolution.
- [#19](https://github.com/the-mindful-dude/simplify/issues/19) — hosted registry API and immutable distribution.
