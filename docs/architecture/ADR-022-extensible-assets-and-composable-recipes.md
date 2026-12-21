# ADR-022 — Extensible asset contracts and composable documented recipes

- **Status:** Accepted product decision.
- **Related work:** [#15](https://github.com/the-mindful-dude/simplify/issues/15), [#16](https://github.com/the-mindful-dude/simplify/issues/16), [#24](https://github.com/the-mindful-dude/simplify/issues/24).

## Context

Simplify distributes multiple kinds of reusable software. The common registry must understand identity, version, compatibility, dependencies, documentation, previews and installation without knowing the internal behavior of every individual asset.

Recipes must be useful compositions, not opaque bundles or copied source trees.

## Decision

Preserve the existing user-facing asset vocabulary: UI components, blocks, logic, integrations, recipes and templates. Libraries remain collections of assets, not another asset kind.

Every asset implements a common, versioned contract covering stable identity, publisher, kind, description, version, license, targets, implementation entries, declared files, dependencies, capabilities, installation, configuration, structured documentation, preview and source provenance.

Specialized metadata is validated through kind-specific or namespaced extension schemas. Generic registry, API, catalog and CLI operations use the common contract. Specialized preview or installation behavior is provided by optional handlers behind explicit interfaces; the core must not accumulate per-asset conditionals.

A recipe is a first-class asset that:

- References other assets by stable publisher-qualified identity and version constraint.
- Declares the role of each dependency and required/optional capability bindings.
- Defines configuration, compatibility, installation order and alternatives.
- Provides structured usage documentation and a composed preview.
- Does not duplicate the implementation files of its dependencies.

Each dependency remains independently identifiable, versioned, documented and installable where its own contract permits. Installing a recipe resolves the full graph into one reviewable installation plan and records the recipe and resolved dependency versions.

Structured recipe documentation includes an overview, architecture, included assets and roles, prerequisites, installation, configuration, environment variables, usage examples, customization, adapter replacement, limitations, troubleshooting, security considerations and upgrade guidance.

## Consequences

New asset kinds and recipe-specific behavior extend contracts through schemas and adapters rather than hardcoded conditions. The schema version must evolve explicitly, with compatibility and migration tests. Recipe publishing must validate the dependency graph, documentation and composed preview as part of the publication pipeline.
