# Library Manifest

Status: target public contract. Manifest evolution and repository source resolution are tracked in [#15](https://github.com/the-mindful-dude/simplify/issues/15) and [#17](https://github.com/the-mindful-dude/simplify/issues/17).

A library is a versioned distributable collection of related assets. Its root manifest is stored at `simplify/library.json` in the source repository.

A library is not a replacement for asset identity. Each asset declared by a library has its own stable ID and version and can be installed independently where its manifest supports installation.

## Responsibilities

The library manifest declares:

- Library identity, display name, description, version and license.
- Asset manifest paths that are intentionally published.
- Optional shared documentation and maintainer information.
- Shared dependency or compatibility constraints where appropriate.
- Publishing inclusion/exclusion policy for explicitly declared content.
- Library-level release grouping.

## Required information

| Field           | Meaning                                               |
| --------------- | ----------------------------------------------------- |
| `schemaVersion` | Library manifest schema revision.                     |
| `id`            | Stable library ID.                                    |
| `name`          | Display name.                                         |
| `description`   | Library purpose and scope.                            |
| `version`       | Library release version.                              |
| `license`       | Default license/attribution policy.                   |
| `assets`        | Explicit list of asset identities and manifest paths. |

Each asset declaration should identify both the stable asset ID and a repository-relative manifest path. The manifest path is an explicit source declaration, not a hint to search the repository.

## Example

```json
{
  "schemaVersion": 2,
  "id": "agent-platform",
  "name": "Agent Platform",
  "description": "Reusable assets for building AI agent experiences.",
  "version": "1.0.0",
  "license": "MIT",
  "assets": [
    {
      "id": "blocks/agent-chat",
      "manifest": "simplify/assets/agent-chat/asset.json"
    },
    {
      "id": "logic/agent-runtime",
      "manifest": "simplify/assets/agent-runtime/asset.json"
    },
    {
      "id": "integrations/postgresql",
      "manifest": "simplify/assets/postgresql/asset.json"
    },
    {
      "id": "recipes/agent-chat-postgres",
      "manifest": "simplify/assets/agent-chat-postgres/asset.json"
    }
  ]
}
```

This illustrates the intended shape; the current schema implementation still uses its earlier string asset references. Migration to explicit identity/manifest records must be versioned and tested.

## Rules

- Asset manifest paths must be unique, relative and stay within the repository.
- Every declared path must exist at the commit being synchronized.
- The manifest is the sole asset-discovery declaration for that library.
- Simplify must not recursively scan for unlisted manifests.
- The library manifest must not duplicate asset implementations.
- Publishing must exclude secrets, environment files, Git internals, dependencies and generated output by default.
- A library release must record the exact source commit.
- Published asset and library versions are immutable.
- Removing an asset from a newer library release must not delete its previously published asset versions.

## Repository source and organization ownership

The Simplify organization owns the library record and connects a GitHub account as its GitHub integration. A repository is selected as the source for a specific library validation or publication operation; it is not permanently linked to the organization. The publication record captures the stable repository ID, exact commit SHA and manifest path. The repository remains the canonical source for the source code and history in the MVP.

Repository identity and GitHub metadata are stored as source association data; GitHub-specific API types do not belong in the library manifest or core asset model.
