# @simplify-dev/cli

The `simplify` command-line application for validating, inspecting and installing registry assets into real developer projects.

## Current command surface

The current command handlers include:

- `init` — initialize Simplify project configuration and lock metadata.
- `library-init` — scaffold library authoring metadata.
- `asset-create` and `asset-validate` — create and validate asset manifests.
- `library-build` — validate and build a distributable library candidate.
- `add`, `update`, `remove` and `diff` — install and reconcile assets.
- `search` — search public assets with category/publisher filters and cursor-based pagination.
- `info` and `list` — inspect registry metadata and installed assets.
- `doctor` — diagnose project configuration and installation state.

The registry client now supports both the existing local source-v1 fixture/authoring transport and the hosted public HTTP API. Configure `registry.url` in `simplify.config.json` or set `SIMPLIFY_REGISTRY_URL` to the registry API base URL to use remote distribution. Remote requests have bounded timeouts and response sizes, reject redirects, validate returned manifests, and verify each immutable source file's SHA-256 integrity before the installer receives its bytes.

The hosted client currently supports public catalog search with opaque cursor pagination, publisher-qualified asset references, latest public asset metadata, immutable version retrieval, and source-file retrieval. Unqualified asset references are resolved across catalog pages before the client accepts a publisher, so a second publisher cannot be hidden beyond the first result page. The CLI exposes `simplify search`, `simplify info` / `simplify view`, and publisher-qualified `simplify add`. Private-asset token exchange, full dependency-version constraint selection, publishing, and the remaining update/remove workflows are not yet complete. Local filesystem transport remains available for explicit authoring and fixture workflows; it is not used as a fallback after a hosted request fails.

## Hosted registry configuration

In a project configuration:

```json
{
  "registry": {
    "url": "https://registry.example.com"
  }
}
```

Or set `SIMPLIFY_REGISTRY_URL` for commands that run outside an initialized project. Optional bearer credentials are read from `SIMPLIFY_REGISTRY_TOKEN`; never put tokens in the registry URL or commit them to project configuration.

Examples:

```bash
simplify search "agent chat" --category blocks --limit 20
simplify search "agent chat" --category blocks --limit 20 --cursor <nextCursor>
simplify view @publisher/blocks/agent-chat
simplify add @publisher/blocks/agent-chat --dry-run
```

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

```bash
SIMPLIFY_REGISTRY_URL=https://registry.example.com pnpm dlx @simplify-dev/cli add @publisher/blocks/agent-chat
```

The hosted CLI uses the same cursor-based public catalog contract as the website. JSON search output includes `nextCursor`; pass it back with `--cursor` to request the next page. The local filesystem client is not a production fallback.

## Tracking

- [#20](https://github.com/the-mindful-dude/simplify/issues/20) — remote registry integration and copy-paste installation.
- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — common asset identity and source contracts.
