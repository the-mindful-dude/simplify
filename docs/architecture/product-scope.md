# Product Scope

Status: Current product contract. Detailed implementation work is tracked in GitHub Issues #14–#24.

## 1. Product definition

Simplify is a developer platform for discovering, inspecting, composing, publishing and installing reusable software assets.

The product addresses the gap between finding code and integrating it reliably. An installable asset must communicate its identity, supported targets, dependencies, configuration, installation behavior, documentation, preview and source provenance.

Simplify is not a code-hosting service, GitHub replacement, package-manager replacement, general-purpose application host, social network or runtime that consuming applications must load.

## 2. Core product loop

1. Discover a public asset or recipe without authentication.
2. Inspect its implementation, compatibility, dependencies, documentation, preview and release history.
3. Install it into an existing project through a copyable CLI command.
4. Compose independently usable assets into a feature through a recipe.
5. Publish and maintain assets from an authorized source repository.

The website and CLI consume the same registry contracts. Neither maintains a separate catalog or a separate interpretation of asset metadata.

## 3. Asset vocabulary

Assets remain the primary public vocabulary. Preserve these names:

| Asset kind    | Responsibility                                                                        |
| ------------- | ------------------------------------------------------------------------------------- |
| UI components | Reusable visual primitives with accessible behavior and stable APIs.                  |
| Blocks        | Functional interface compositions built from components and behavior contracts.       |
| Logic         | Reusable behavior, state machines and domain-independent algorithms.                  |
| Integrations  | Adapters implementing explicit contracts for external services or runtimes.           |
| Recipes       | Documented compositions of other assets, configuration and integration relationships. |
| Templates     | Application or substantial feature starting points composed from reusable assets.     |

Asset kinds have specialized metadata, but all assets share a stable common identity, version, publisher, source, target, dependency, documentation, preview, integrity and installation contract.

Adding a new specialized asset kind must not require hardcoded per-asset handling across the registry, website, API and CLI. Type-specific behavior belongs behind schema-validated extension contracts and optional handlers.

## 4. Asset, library, recipe and source repository

An **asset** is an independently identifiable and versioned unit that can be discovered and installed according to its declared capabilities.

A **library** is a distributable collection of related assets. A library may release several assets together, but each asset retains its own identity and remains independently usable where its manifest declares an installable implementation.

A **recipe** is an asset that composes other assets. It references dependency identities and version constraints, describes the role of each dependency, declares capability bindings and configuration, and provides structured documentation. A recipe must not copy or fork the implementation of the assets it composes.

A **source repository** is an author's normal Git repository. It may contain a complete application, a library, one asset or several assets. A repository is selected as a source for a specific validation or publication operation through the organization's connected GitHub account. Selection does not create a permanent repository-to-organization link. The selected source must declare the asset manifests included in that operation. A repository is not automatically an installable asset merely because it contains source code.

## 5. Recipe requirements

Recipes are first-class publishable assets, not metadata-only bundles.

A recipe must describe:

- The outcome and intended use.
- Required and optional assets with version constraints.
- The responsibility of each asset in the composition.
- Capability and adapter connections.
- Required configuration and environment variables.
- Installation ordering and declarative setup.
- Supported targets and compatibility.
- Alternatives and replacement points.
- Preview scenarios for the integrated result.
- Structured usage documentation.

Structured recipe documentation must support an overview, architecture, contents, prerequisites, installation, configuration, environment variables, asset relationships, usage examples, customization, replacement of providers or persistence adapters, troubleshooting, limitations, security considerations and upgrade notes.

A complete AI-agent recipe may compose a chat block, durable conversation/agent logic, a transport or model integration and a persistence adapter. Each dependency must also be independently publishable and installable.

## 6. GitHub-first MVP source of truth

For the MVP, GitHub is authoritative for source code, manifests, repository history and exact source revisions.

Simplify owns the registry identity, discovery metadata, validation results, preview metadata, publication records, immutable distribution and installation experience. Registry caches and artifacts are derived from a specific GitHub repository and commit and retain that provenance.

A Simplify organization connects a GitHub account (user or GitHub organization) as its GitHub integration. That account connection provides the context for repository discovery and GitHub App authorization; it is not a repository association. GitHub OAuth identity, organization membership and GitHub App installation authorization remain distinct.

An authorized organization member selects a repository for a validation or publication operation. A declared root library manifest or explicit manifest-path configuration identifies the assets included in that operation. The selected branch, tag or release ref is resolved once to an exact commit SHA, and all source reads use that immutable revision.

Publishing is explicit through Studio, CLI or a configured GitHub Actions workflow. A GitHub Release/tag event may initiate publication only under an explicit organization publication configuration and the same authorization and validation pipeline. Ordinary pushes do not automatically synchronize development state or publish assets. Repository rename, transfer, account disconnection, permission revocation or deletion cannot rewrite old publication provenance or invalidate stored immutable artifacts.

GitHub is an MVP source adapter, not a core registry dependency. The asset domain must not import GitHub SDK types or require GitHub concepts in asset identity.

## 7. No filesystem asset discovery

Production registry discovery and ingestion must never scan local directories or recursively walk a server filesystem to find assets.

The authoritative source path is:

1. Resolve the organization's connected GitHub account, then select an authorized repository and exact commit through the GitHub adapter.
2. Read the explicitly declared library manifest.
3. Read only asset manifest paths declared by that manifest.
4. Read only implementation, documentation and preview files declared by validated manifests.
5. Validate content and record the result against the commit SHA.

A local `registry/` directory or filesystem-backed resolver may be retained only as an isolated test fixture or explicit local tooling mode. It is not a production data source, a fallback for API outages or a method of catalog discovery.

`packages/ui` is Simplify's own platform UI implementation. It must not be scanned, ingested, indexed or published as registry content. An independently authored UI asset may use similar technologies, but it needs its own explicit manifest and publication intent.

## 8. Organization ownership

A Simplify organization is the primary ownership, membership, authorization and private-visibility boundary.

Users may have personal publishing namespaces, but organization-owned assets, libraries, recipes and publication records belong to the organization and survive member departure.

GitHub identity and GitHub App installation authorization are separate:

- GitHub OAuth/login establishes the user's linked identity.
- GitHub App installation authorizes access to selected repositories.
- Simplify membership and roles authorize operations on Simplify organization data.

A browser-local workspace selector is not a tenancy or authorization mechanism. Workspaces may be introduced later as optional organizational containers, but they are not required for MVP ownership.

## 9. Previews are mandatory

Preview is a core registry capability. A published asset must declare a preview appropriate to its kind and target.

- UI components and blocks require an interactive visual preview of the actual implementation.
- Recipes require a preview of the composed result.
- Logic and integration assets require a meaningful contract harness, controlled demonstration or executable scenario rather than a fabricated visual.
- Preview fixtures must not require production credentials or access to private consumer services.

Untrusted preview code must execute behind a deliberate isolation boundary with resource limits, no ambient user session, no secrets and restricted network access. A basic iframe is not sufficient if code still executes with the privileges of the main application origin.

## 10. Public website and authenticated Studio

The public website provides the product landing page, registry exploration, asset and recipe details, publisher/library pages, documentation, previews and copyable CLI commands. Public content must be available without authentication unless its visibility is private.

Studio is a separate authenticated experience for organization selection, assets, libraries, recipes, drafts, previews, releases, GitHub account connection, repository discovery and publication history, members and organization settings.

The public site must not mount the authenticated dashboard shell. Public navigation and Studio navigation have separate route and layout ownership. Every visible navigation destination must resolve to a real route.

## 11. Installation modes

| Mode    | Behavior                                                                       |
| ------- | ------------------------------------------------------------------------------ |
| Package | Install a versioned package through the consuming project's package manager.   |
| Source  | Copy declared source files into the consuming project.                         |
| Hybrid  | Copy selected source files and install declared external package dependencies. |

The installer must use registry-declared metadata, resolve dependencies, produce a reviewable plan, verify artifact integrity, protect user changes and track installed versions and hashes. It must never execute arbitrary registry scripts or overwrite secrets.

## 12. Platform UI and registry assets

`packages/ui` is the platform's internal design-system package. It supplies the components used by the Simplify website and Studio. It is not another public registry asset category, a registry content directory or a source repository to ingest automatically.

Public registry assets are authored and published independently with explicit manifests, source provenance and publication intent. The platform UI may be separately packaged by an author in the future, but that is a distinct publication decision and not an automatic consequence of its presence in the monorepo.

## 13. Themes

Cocoa / Burnt Apricot remains the default Simplify platform theme. The platform supports multiple named palettes. Theme identity and appearance mode are separate preferences.

Components consume semantic tokens, never theme-specific raw color values. Theme changes must preserve accessible contrast and semantic status colors. Website theme preferences and token assets installed into consuming applications are separate concerns.

## 14. Logic and integration isolation

- UI components own presentation and interaction semantics, not application business rules.
- Blocks compose UI and behavior interfaces without embedding provider-specific logic.
- Logic assets are framework-independent unless explicitly declared otherwise.
- Integrations implement declared adapter contracts and remain replaceable.
- Recipes compose assets declaratively; they do not contain special per-recipe registry or installer branches.
- Application authentication, authorization, secrets, business policies and data ownership remain with the consuming application unless a specific asset explicitly provides an opt-in integration.

## 15. Initial ecosystem and non-goals

The initial implementation focuses on TypeScript, React and Next.js. The asset model and registry contracts remain extensible to other languages and frameworks.

Simplify is not:

- A replacement for GitHub or general-purpose source hosting.
- A replacement for npm, pnpm or other package managers.
- A mandatory application runtime.
- A general-purpose no-code app builder.
- A social network or issue tracker.

## 16. Acceptance criteria

- Assets remain the stable user-facing concept and existing asset names are preserved.
- Recipes are independently versioned assets with structured documentation and real composition semantics.
- GitHub is the MVP source of truth for source code and repository history.
- Production registry discovery uses explicit GitHub manifest paths, never local filesystem scanning.
- Organization ownership and membership define authorization.
- Preview is required for publication, with a type-appropriate implementation and isolation.
- Public browsing is anonymous and separate from authenticated Studio.
- Cocoa is the default among multiple named themes.
- Platform UI is explicitly separated from registry content.
- The website, API and CLI consume the same asset contracts.
