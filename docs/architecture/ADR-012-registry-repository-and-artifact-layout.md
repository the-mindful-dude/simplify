# ADR-012 — RegistryRepository port and one canonical registry artifact layout

- **Task/ADR:** T-003 / ADR-012
- **Status:** Accepted (ratified; amended 2026-11-27 to the implemented `source-v1`-only resolver)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-012-registry-repository-and-artifact-layout.md`.

## Context

Three competing manifest path conventions existed. The checked-in source layout is `registry/<category>/<name>/@<version>/asset.json`, while old client tooling built doubled or versionless `assets/.../manifest.json` paths. Web filesystem access now lives behind a guarded server adapter that delegates path rules to `@simplify-dev/registry`.

## Decision

- `@simplify-dev/registry` owns one `RegistryArtifactResolver` with exactly one layout, `source-v1`; any other discriminator is rejected with `UNSUPPORTED_ARTIFACT_LAYOUT`.
- The canonical source layout is `registry/<category>/<name>/@<version>/asset.json`; no published on-disk layout is defined. Published distribution is URL-based and independent of the source tree.
- `modules/registry` owns the client-safe `RegistryRepository` port and the real adapter behind a `server-only` `./server` subpath. The adapter must not build a second filesystem path or independently re-validate manifests.
- The former web FS/path logic moves behind the port; unknown layouts have no compatibility shim. CLI consumption is covered against the checked-in `ui/button@1.0.0` manifest.
- `published-v1` is deferred until a superseding ADR defines the format, real immutable artifacts exist, a pipeline validates releases, provenance/integrity is recorded, and contract tests cover all consumers.

## Consequences

One path authority and one validation authority replace three conventions; server-only I/O is enforced and CLI/web paths converge. There is no layout compatibility shim, so migration must be staged and verified. `apps/registry-api` and GitHub integration are untouched.

## Transcription note

This is a concise summary of the recovered decision intent, including the 2026-11-27 amendment. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
