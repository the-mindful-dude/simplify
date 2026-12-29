# Recipe Manifest

Status: partially implemented. The common asset schema and registry semantic validator enforce recipe composition structure, component references, capability bindings/alternatives, and structured documentation. The shared resolver expands required components and optional components explicitly referenced by either side of a capability binding. The CLI planner carries selected component versions, bindings, configuration inputs and declarative setup into one reviewable plan; the lockfile preserves that recipe provenance. Public asset pages now render the 13 structured recipe documentation sections, ordered component composition, capability bindings, alternatives, configuration inputs and declarative setup from the selected immutable version. A complete source/documentation/preview fixture and independently installable dependency closure are checked in and exercised by the resolver tests. Publishing that reference recipe through the GitHub-backed release workflow and executing a composed preview remain tracked in [#16](https://github.com/the-mindful-dude/simplify/issues/16).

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

These properties are rejected on non-recipe assets. Registry semantic validation checks duplicate component identities and installation orders, declared binding consumers/providers, required/provided capability agreement, duplicate bindings, capability coverage through bindings or declared alternatives, duplicate configuration keys, safe secret examples, and unique setup IDs/orders. This semantic pass validates the recipe's local declarations; the shared dependency resolver separately loads referenced assets, selects compatible published versions, expands their transitive dependencies and detects cycles across the complete graph. A release must pass both local manifest validation and resolver validation.

## Validation

A recipe manifest is structurally valid only when its local declarations satisfy the schema and semantic rules. A recipe is installable only after the shared resolver additionally proves that:

- Every required asset exists at a compatible published version.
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

## Implementation boundary

The schema and semantic validator establish a declarative recipe contract. The shared dependency resolver loads required component assets, includes optional components referenced as either a capability consumer or provider, applies normal SemVer compatibility/backtracking, and detects cycles across recipe composition and ordinary dependencies. The checked-in Agent Chat Postgres fixture now includes source and documentation payloads for the complete UI, block, logic, provider and persistence dependency closure; tests validate every manifest-declared file and resolve the full graph. The CLI planner carries the selected component versions, bindings, configuration declarations and ordered setup steps alongside the ordinary file/package/configuration plan. The add command displays those instructions without exposing secret values. Lockfile schema version 1 stores the recipe composition and exact selected component versions as an optional field, preserving compatibility with existing non-recipe records. Public recipe detail pages render the structured documentation and composition metadata from the exact selected publication version, including component links and capability relationships. Composed previews remain a separate implementation stage.
