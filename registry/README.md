# Local Registry Fixtures

This directory currently contains checked-in registry-shaped data used for local development and tests. It is not the production registry, a hosted catalog or the MVP source of truth.

For the MVP, GitHub repositories linked to Simplify organizations are authoritative for source code, manifests and repository history. The hosted registry is derived from explicitly declared manifests and their files at immutable repository commit SHAs.

## Fixture layout

The current fixture tree uses the legacy source-v1 structure:

```text
registry/
├── index.json
├── ui/
├── blocks/
├── logic/
├── integrations/
├── recipes/
└── templates/
```

The fixture index still contains more summaries than complete source payloads. A complete reference dependency closure is now checked in for ui/button, ui/input, blocks/agent-chat, logic/chat-controller, logic/conversation-state-management, integrations/vercel-ai, integrations/postgresql and recipes/agent-chat-postgres. Tests verify every source, documentation and preview path declared by these manifests and resolve the recipe through the shared dependency graph. These remain local fixtures, not published production releases.

## Production discovery prohibition

Production registry ingestion must not:

- Scan this directory.
- Walk a server filesystem to discover assets.
- Recursively scan repository trees for arbitrary asset manifests.
- Treat directory names as asset declarations.

Production ingestion reads the declared root library manifest, the explicitly listed asset manifests and only the files those validated manifests declare, through the GitHub adapter at an exact commit.

## Allowed fixture use

This directory may be read only by:

- Isolated unit/integration tests that inject fixture mode explicitly.
- Local authoring tools that are explicitly pointed at a local project.

It must never be used as a fallback when GitHub or the public registry API is unavailable.

## Tracking

- [#15](https://github.com/the-mindful-dude/simplify/issues/15) — GitHub-backed source resolution and no filesystem discovery.
- [#19](https://github.com/the-mindful-dude/simplify/issues/19) — hosted registry API and immutable artifact distribution.
