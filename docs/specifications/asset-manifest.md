# Asset Manifest

Status: target public contract. Schema implementation and compatibility work is tracked in [#15](https://github.com/the-mindful-dude/simplify/issues/15) and recipe-specific extensions in [#16](https://github.com/the-mindful-dude/simplify/issues/16).

An asset is the primary unit of discovery, versioning and installation in Simplify. Every asset has one stable identity, one publisher, one or more implementation targets, an immutable version and an explicit description of the content and behavior being distributed.

The existing asset names remain the public vocabulary:

- `ui`
- `blocks`
- `logic`
- `integrations`
- `recipes`
- `templates`

Libraries are collections of assets, not an additional asset kind.

## Common contract

Every asset manifest must describe:

| Area            | Required information                                                               |
| --------------- | ---------------------------------------------------------------------------------- |
| Identity        | Stable asset ID, kind, publisher-qualified address and display name.               |
| Description     | Purpose, summary and supported use cases.                                          |
| Version         | Immutable semantic version.                                                        |
| License         | License identifier and attribution.                                                |
| Targets         | Language, framework, runtime and platform compatibility.                           |
| Implementations | Target-specific entry points and installation modes.                               |
| Files           | Explicit relative content paths and file roles.                                    |
| Dependencies    | Other Simplify assets, packages and required capabilities.                         |
| Installation    | Package, source or hybrid strategy and declarative setup.                          |
| Configuration   | Required values, safe examples, environment and configuration changes.             |
| Documentation   | Structured usage documentation and references.                                     |
| Preview         | Type-appropriate preview descriptor and scenarios.                                 |
| Provenance      | Repository identity, manifest path, exact source commit and publication integrity. |
| Extensions      | Namespaced, schema-validated metadata for specialized asset behavior.              |

## Asset identity

The existing category/name identity remains stable, for example `blocks/agent-chat`. The public address must also be publisher-qualified so independently published assets cannot collide. A proposed CLI-facing address is `@publisher/blocks/agent-chat`.

The display name is not an identity. Renaming an asset's display name must not silently change its stable identity or break dependency references.

## Asset kinds and extensibility

Each asset declares exactly one current asset kind. Specialized metadata is validated through the schema registered for that kind or extension. The registry may use a type-specific renderer or installer adapter where a capability requires it, but generic catalog, version, provenance, search and distribution behavior must use the common contract.

Adding an asset kind must not require individual special cases for every asset across the registry, API, website or CLI. Avoid dynamic plugin execution inside the privileged registry process.

## Files and source paths

Manifests explicitly declare the files that belong to the asset. Paths are relative to the asset's declared root within the source repository and must not escape that root.

Production ingestion reads a manifest at an exact GitHub commit and then reads only the paths declared by that manifest. It must not recursively scan directories, infer assets from folder names or discover files from a server-local registry directory.

A local filesystem resolver may be used only by explicit test fixtures or local tooling. It is not a production registry source.

## Dependencies and installation

Dependencies distinguish Simplify registry assets from external package dependencies. Optional dependencies, version constraints, capabilities and reasons must be explicit.

An asset declares which installation modes it supports:

- `package` — install a versioned package through the consuming project's package manager.
- `source` — copy validated, declared source files into the consuming project.
- `hybrid` — copy selected source and install declared external package dependencies.

Installation must be declarative. Manifests must not request arbitrary lifecycle scripts or unrestricted commands.

## Documentation and preview

An asset must provide structured documentation appropriate to its kind and target. Documentation must explain purpose, prerequisites, installation, configuration, usage, customization, limitations and troubleshooting.

Every published asset must declare a meaningful preview:

- UI components and blocks provide an interactive visual preview.
- Recipes preview the composed result.
- Logic and integration assets provide a contract harness, controlled demonstration or executable scenario.

A preview must correspond to the actual version being published. It must use safe fixtures and must not require production credentials.

## Provenance

Each synchronized or published asset version records:

- Stable repository identity and repository URL.
- Manifest path within the source repository.
- Exact source commit SHA.
- Publisher and owning Simplify organization.
- Version and publication state.
- Validation result and timestamp.
- Artifact/file integrity metadata.

Published versions are immutable. A source repository changing later must not change an existing version.

## Current implementation note

The current schema implementation is an earlier contract and does not yet represent all recipe composition, structured documentation, organization ownership or preview requirements described here. Those additions require an explicit schema revision and migration rather than undocumented fields being introduced ad hoc.
