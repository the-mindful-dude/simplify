# Recipe Manifest

Status: partially implemented. The common asset schema validates recipe composition metadata and structured documentation; graph resolution, capability satisfiability and unified installation remain tracked in [#16](https://github.com/the-mindful-dude/simplify/issues/16).

A recipe is a first-class Simplify asset that documents and coordinates a composition of other independently identifiable assets. It is not just a list of dependencies, a copied source bundle or a separate category of opaque code.

A recipe has its own identity, publisher, version, compatibility, documentation, preview and provenance. Assets referenced by the recipe retain their own identities, versions, source repositories and installation behavior.

## Composition model

A recipe declares:

- The intended outcome and user-facing capability.
- Required and optional asset dependencies.
- Version constraints for every dependency.
- The role of each dependency in the composition.
- Capability bindings between assets.
- Required configuration and environment values.
- Optional alternative providers/adapters.
- Setup and installation ordering.
- Supported targets and compatibility.
- The integrated preview and demo scenarios.

The composition must be declarative and validated. The registry, installer and documentation renderer must not contain hardcoded logic for individual recipes.

## Structured usage documentation

Every published recipe must include structured documentation covering:

1. Overview and expected outcome.
2. Architecture and asset relationship diagram/data.
3. Included assets and the responsibility of each.
4. Prerequisites and supported environments.
5. Installation instructions.
6. Configuration inputs and environment variables, with safe example values.
7. How the assets interact and exchange data.
8. Basic usage examples.
9. Customization and extension points.
10. How to replace provider, transport or persistence integrations.
11. Troubleshooting and known limitations.
12. Security and production-readiness considerations.
13. Upgrade and migration guidance.

The documentation renderer may support Markdown within structured sections, but section identity and ordering must remain machine-readable so the website, CLI and other clients can present the same information.

## Example

A complete AI-agent recipe could reference:

- `blocks/agent-chat` — interactive conversation interface.
- `logic/agent-runtime` — framework-independent agent lifecycle and orchestration.
- `logic/durable-conversation` — durable conversation/session state contract.
- `integrations/model-provider` — adapter to a selected model provider.
- `integrations/postgresql` — persistence adapter.
- `recipes/agent-chat-postgres` — documented composition and configuration of the assets above.

Each dependency is independently discoverable and installable where its own manifest permits. The recipe describes the complete working system and the exact way the assets connect without duplicating their source files.

## Implemented manifest shape

Recipe manifests use the common asset identity and add two required properties when `category` is `recipes`:

- `composition`: purpose, outcome, audience, ordered independently published components, capability bindings, alternatives, configuration inputs and declarative setup steps.
- `recipeDocumentation`: machine-readable sections for overview, architecture, included assets, prerequisites, installation, configuration, interactions, usage, customization, replacement, troubleshooting, security and upgrades.

These properties are rejected on non-recipe assets. The schema validates structure only; it does not yet prove that referenced assets exist, that bindings are satisfiable, or that the graph is cycle-free.

## Validation

A recipe is valid only when:

- Every required asset exists at a valid version.
- Dependency constraints resolve for the selected target.
- No dependency cycle or self-reference exists.
- Required capabilities have compatible implementations.
- Required configuration has a safe, documented contract.
- Installation steps are declarative and safe.
- Documentation covers all required sections.
- The composed preview is available and bound to the same recipe/dependency versions.

## Installation behavior

Installing a recipe produces one reviewable installation plan containing the resolved asset graph, files, package dependencies, configuration changes and manual steps. The installer applies each asset through its normal installation contract. It must not copy a duplicated implementation embedded in the recipe.

The lockfile records the recipe and the resolved versions of its component assets so updates can be planned and audited.

## Implementation note

This document defines the target contract. The current schema implementation does not yet include the full composition and structured documentation model; it must be introduced through an explicit schema revision and compatibility tests.
