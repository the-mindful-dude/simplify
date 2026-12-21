# @simplify-dev/cli

The `simplify` command-line application for validating, inspecting and installing registry assets into real developer projects.

## Current command surface

The current command handlers include:

- `init` — initialize Simplify project configuration and lock metadata.
- `library-init` — scaffold library authoring metadata.
- `asset-create` and `asset-validate` — create and validate asset manifests.
- `library-build` — validate and build a distributable library candidate.
- `add`, `update`, `remove` and `diff` — install and reconcile assets.
- `info` and `list` — inspect registry metadata and installed assets.
- `doctor` — diagnose project configuration and installation state.

The current registry access path is filesystem-backed. It is not yet the hosted public registry experience. Remote search, remote asset retrieval, publisher-qualified addresses and authorized publishing remain implementation work.

## Responsibilities

- `commands/` — command parsing, help, output formatting and command handlers.
- `detection/` — project root, language, framework, package manager and monorepo detection.
- `installation/` — package, source and hybrid installation, safe writes, planning and lockfile tracking.
- `updates/` — diff, update, conflict detection and removal behavior.
- `library-build` — deterministic local build and provenance candidate generation.

## Boundaries

- Depends on registry and tooling public contracts.
- Must not import web application internals, React UI or server-only auth modules.
- GitHub authorization/publishing is accessed through explicit contracts, not by importing GitHub App internals into the installer.
- Must work without a real terminal in tests and CI.
- Must verify integrity, protect user-modified files and never expose secrets.
- Must never execute arbitrary registry-provided scripts.

## Remote registry direction

The target user workflow is a copyable command from an asset or recipe page, for example:

~~~bash
pnpm dlx @simplify-dev/cli add @publisher/blocks/agent-chat
~~~

The hosted CLI will use the same remote registry API contract as the website. The local filesystem client is not a production fallback.

## Tracking

- [#20](https://github.com/the-mindful-dude/simplify/issues/20) — remote registry integration and copy-paste installation.
- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — common asset identity and source contracts.
