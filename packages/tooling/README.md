# @simplify-dev/tooling

Build-time and authoring tools for validating asset manifests and producing deterministic library artifacts.

## Current responsibilities

- `src/asset-validator/` — manifest, dependency, file-reference and path validation.
- `src/library-builder/` — deterministic collection of declared source files, integrity hashing and provenance candidate generation.
- `src/preview-runtime/` — reserved boundary for isolated preview tooling; a production-safe preview runtime is not implemented yet.

## Boundaries

- Depends on schemas and registry contracts.
- Must not import React, UI components, the web application or the CLI.
- Must not execute arbitrary repository or registry scripts.
- Must read only explicitly declared asset paths when building a library.
- Must exclude secrets, environment files, Git internals, dependencies and generated output by default.
- Build output must be deterministic for the same source revision and configuration.
- A local build produces a candidate; only the authorized publication pipeline can create a trusted immutable publication record.

## Status

Asset validation and library building have implementations and tests. Preview execution remains a separate required product capability and must be isolated from privileged application processes.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — explicit asset source and manifest contracts.
- [#17](https://github.com/the-mindful-dude/simplify/issues/17) — GitHub-backed source synchronization and publishing.
- [#18](https://github.com/the-mindful-dude/simplify/issues/18) — isolated asset previews.
