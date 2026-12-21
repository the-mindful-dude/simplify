# Simplify MVP Roadmap

This is the active product and implementation roadmap for Simplify. Each phase links to a detailed GitHub issue; the issue is the execution record for its acceptance criteria, design details, implementation tasks and verification evidence.

Simplify is a developer platform for discovering, inspecting, composing, publishing and installing reusable software assets. The public asset vocabulary remains UI components, blocks, logic, integrations, recipes and templates. Libraries group assets. Recipes are first-class assets that compose independently usable assets and provide structured usage documentation.

## Non-negotiable MVP constraints

- GitHub is the source of truth for source code, manifests and repository history during the MVP.
- Simplify owns asset identity, organization ownership, validation, discovery, preview, publication records, immutable distribution and installation.
- A repository must be explicitly linked to a Simplify organization and explicitly declare the asset manifests it publishes.
- Pushes automatically synchronize the declared assets for linked repositories. Stable publication is separately authorized and immutable.
- Production registry discovery must not scan local/server filesystems or recursively scan repositories for arbitrary manifests. It reads explicit manifest paths at a pinned GitHub commit.
- `packages/ui` is Simplify's own platform UI/design system. It is not an automatically discoverable or publishable registry asset.
- Recipes are assets. They reference and compose other assets without copying their source and include structured documentation for setup, configuration, relationships, usage, customization, security and upgrades.
- Preview is a mandatory publication/discovery capability appropriate to each asset kind. Untrusted preview content requires isolation.
- Simplify organizations own assets, libraries, recipes and repository links. GitHub identity and GitHub App repository authorization are separate from Simplify organization membership.
- Public discovery works without signing in. Authenticated Studio is separate from the public website.
- Cocoa / Burnt Apricot remains the default platform theme; multiple named themes are supported independently from appearance mode.
- Keep logic, presentation, integrations, transport, persistence and provider adapters isolated behind explicit contracts. A change to one asset must not require unrelated assets to change.

## Existing foundation and known gaps

The repository already contains useful foundations: shared schemas, an asset resolver and validation, package/source/hybrid installation logic, project detection, installation planning and lockfile tracking, a token generator, a custom UI package, frontend domain modules and GitHub webhook infrastructure.

Those foundations are not the same as an end-to-end hosted product. The current registry client is filesystem-backed, the web application has only a small number of implemented routes, the workspace switcher is fixture/local-preference based, and the registry API is currently a health/webhook receiver rather than the complete public registry API.

The checked-in `registry/` directory is local repository content, not a production registry source. Its index contains summaries that do not all have complete versioned manifests and implementation payloads. This data must not be treated as evidence that those assets are currently installable. Use it only as explicit test fixture data until complete GitHub-backed publication and distribution exist.

`packages/ui` is the platform's design-system package. It remains separate from user-published assets. The current Cocoa token foundation is retained, while multiple theme support is future implementation work.

## Phase 0 — Product and architecture contract

Tracking: [#14 — Establish the MVP product model and reconcile architecture contracts](https://github.com/the-mindful-dude/simplify/issues/14)

- [x] Update the repository's product overview and product scope to position Simplify as an asset discovery, composition, publishing and installation platform.
- [x] Define GitHub as the canonical MVP source for source code, manifests and repository history.
- [x] Define organization-first ownership, public discovery and the separate authenticated Studio experience.
- [x] Define the no-filesystem-discovery rule and the platform UI versus registry asset boundary.
- [x] Record recipes as first-class assets and preview as a required platform capability.
- [ ] Reconcile every older architecture decision, specification and package boundary with the current product contract.
- [ ] Remove or explicitly supersede contradictory user-scoped workspace and dark-only statements.
- [ ] Verify that all public documentation describes implemented behavior accurately and distinguishes target behavior from shipped functionality.

## Phase 1 — Extensible asset and source contracts

Tracking: [#15 — Define extensible asset contracts and GitHub-backed registry source resolution](https://github.com/the-mindful-dude/simplify/issues/15)

- [x] Document the common asset contract and preserve the existing asset vocabulary.
- [x] Document publisher-qualified identity while retaining stable category/name asset IDs.
- [x] Specify manifest-declared repository paths as the only production ingestion scope.
- [ ] Evolve the schema with type-specific, schema-validated extensions.
- [ ] Define explicit file roles and source path containment for every implementation, documentation and preview file.
- [ ] Add manifest compatibility/migration behavior and validation fixtures.
- [ ] Define a provider-neutral source repository contract with a GitHub implementation.
- [ ] Remove production filesystem registry discovery and retain local filesystem fixtures only for explicit test/tooling use.
- [ ] Ensure each asset version resolves from one immutable source commit and integrity record.
- [ ] Add contract tests proving new asset types do not require hardcoded core registry branches.

## Phase 2 — First-class recipes and structured documentation

Tracking: [#16 — Make recipes first-class composable assets with structured usage documentation](https://github.com/the-mindful-dude/simplify/issues/16)

- [x] Document recipes as assets that compose other independently published assets.
- [x] Define the AI-agent example with a chat block, durable logic, provider integration and persistence integration.
- [x] Define the required structured recipe documentation sections.
- [ ] Implement recipe composition metadata, dependency roles, capability bindings and alternatives.
- [ ] Implement schema validation for recipe dependencies and documentation.
- [ ] Extend dependency resolution to validate compatible recipe graphs.
- [ ] Generate one installation plan for the recipe and its resolved assets.
- [ ] Render structured documentation and architecture relationships in public asset pages.
- [ ] Publish a complete reference recipe whose dependencies are independently installable.
- [ ] Track the recipe and exact resolved dependency versions in the project lockfile.

## Phase 3 — Organization ownership and authorization

Tracking: [#21 — Implement organization-first identity, membership and authorization](https://github.com/the-mindful-dude/simplify/issues/21)

- [x] Establish the organization as the asset, library, recipe and repository ownership boundary.
- [x] Separate GitHub identity linking from GitHub App installation authorization.
- [ ] Implement persistent organizations, users, memberships and roles.
- [ ] Implement organization-scoped publisher namespaces and visibility.
- [ ] Implement server-side permission checks for asset editing, repository linking, publishing and private reads.
- [ ] Make organization-owned assets survive member removal or departure.
- [ ] Replace fixture-backed workspace assumptions with organization context.
- [ ] Add audit events for membership, repository association and publication ownership changes.
- [ ] Add cross-organization authorization and revoked-membership tests.

## Phase 4 — GitHub repository linking and automatic synchronization

Tracking: [#17 — Implement GitHub organization linking and automatic repository synchronization](https://github.com/the-mindful-dude/simplify/issues/17)

- [x] Specify the repository-to-organization association and explicit manifest declaration contract.
- [x] Specify commit-pinned synchronization, idempotency and immutable release behavior.
- [ ] Implement authorized repository linking and unlinking.
- [ ] Implement initial synchronization through the GitHub API using explicit manifest paths.
- [ ] Process push events to synchronize declared development assets automatically.
- [ ] Process authorized release markers for stable publication.
- [ ] Ensure duplicate and out-of-order webhook events cannot create duplicates or regress state.
- [ ] Handle repository rename, transfer, deletion and permission revocation.
- [ ] Provide synchronization status, retry and failure diagnostics in Studio.
- [ ] Provide a documented GitHub Actions workflow for validation and publication.
- [ ] Verify GitHub source identity and Simplify organization authorization independently.

## Phase 5 — Mandatory isolated preview system

Tracking: [#18 — Build the mandatory isolated asset preview system](https://github.com/the-mindful-dude/simplify/issues/18)

- [x] Define type-appropriate previews for UI, blocks, logic, integrations, recipes and templates.
- [x] Define the preview security boundary and isolation requirements.
- [ ] Implement preview descriptors and version-bound preview artifacts.
- [ ] Implement isolated preview execution with resource, time and network limits.
- [ ] Add interactive visual previews for components and blocks.
- [ ] Add composed previews for recipes and templates.
- [ ] Add contract harnesses or controlled demonstrations for logic and integrations.
- [ ] Require preview validation during publication.
- [ ] Add accessible controls, meaningful error states and reduced-motion support.
- [ ] Test malicious preview content, timeout, network policy and session isolation.

## Phase 6 — Hosted registry API and distribution

Tracking: [#19 — Implement the public registry API and GitHub-backed distribution layer](https://github.com/the-mindful-dude/simplify/issues/19)

- [x] Define the API/source boundary and public versus private access requirements.
- [x] Define the mutable discovery projection versus immutable version/artifact separation.
- [ ] Implement the versioned public API for search, assets, versions, libraries, publishers and recipes.
- [ ] Implement GitHub-backed source resolution at immutable commits.
- [ ] Implement immutable artifact storage and integrity verification.
- [ ] Implement public asset reads without authentication.
- [ ] Implement private asset authorization and safe caching.
- [ ] Implement preview metadata and preview session/artifact delivery.
- [ ] Implement pagination, cache validators, rate limits and stable error contracts.
- [ ] Publish machine-readable API documentation.
- [ ] Remove filesystem-root assumptions from production registry transport.

## Phase 7 — Remote CLI and installation experience

Tracking: [#20 — Connect the Simplify CLI to the remote registry and provide copy-paste installation](https://github.com/the-mindful-dude/simplify/issues/20)

- [x] Preserve the existing project detection, installation planning and safe file operation foundation.
- [ ] Implement the remote registry client used by both the website and CLI contract.
- [ ] Implement publisher-qualified search, view and add commands.
- [ ] Generate copyable commands on every installable asset and recipe page.
- [ ] Support anonymous installation of public assets and scoped authorization for private assets.
- [ ] Resolve asset and recipe dependency graphs from the remote registry.
- [ ] Verify content integrity before applying installation.
- [ ] Preserve package/source/hybrid modes, conflict detection, safe writes, rollback and lockfile tracking.
- [ ] Implement authorized publishing from a local project or CI workflow.
- [ ] Ensure CLI documentation and website commands remain consistent.

## Phase 8 — Public discovery and authenticated Studio

Tracking: [#22 — Build separate public discovery and authenticated Studio experiences](https://github.com/the-mindful-dude/simplify/issues/22)

- [x] Define public discovery without authentication and a separate authenticated Studio.
- [ ] Remove the global authenticated shell from public routes.
- [ ] Implement the public landing page.
- [ ] Implement public explore/search and filters.
- [ ] Implement durable asset, recipe, library and publisher detail routes.
- [ ] Render structured documentation, previews and copyable installation commands.
- [ ] Implement Studio organization selection and organization-scoped navigation.
- [ ] Implement asset, library, recipe, repository and release management surfaces.
- [ ] Remove dead navigation routes and implement real empty/loading/error/blocked states.
- [ ] Add responsive browser tests for public and authenticated route groups.

## Phase 9 — Multiple themes

Tracking: [#23 — Introduce multiple named themes with Cocoa as the default](https://github.com/the-mindful-dude/simplify/issues/23)

- [x] Preserve Cocoa / Burnt Apricot as the default platform theme.
- [x] Define theme identity separately from light/dark appearance mode.
- [ ] Implement canonical theme token data and deterministic generation.
- [ ] Add at least one additional complete named theme.
- [ ] Ensure all components consume semantic tokens only.
- [ ] Add separate persistence for theme and appearance mode.
- [ ] Prevent hydration flashes and preserve the user's explicit choice.
- [ ] Verify contrast, focus, state colors and reduced-motion behavior across themes.
- [ ] Add theme selection to public pages and Studio.

## Phase 10 — Enforced architecture and end-to-end quality

Tracking: [#24 — Enforce module boundaries, asset isolation and end-to-end quality gates](https://github.com/the-mindful-dude/simplify/issues/24)

- [x] Document logic, integration, presentation, transport and persistence isolation.
- [x] Document that packages/ui is platform UI, not registry content.
- [x] Document the no-filesystem-discovery rule.
- [ ] Enforce dependency direction, public entry points and no circular imports.
- [ ] Add tests proving packages/ui is excluded from registry ingestion.
- [ ] Add tests proving production discovery cannot use filesystem directory scans.
- [ ] Enforce the GitHub adapter/domain boundary.
- [ ] Enforce preview isolation and no execution of untrusted code in privileged processes.
- [ ] Add API, CLI, web and recipe contract integration tests.
- [ ] Add browser, accessibility, security and performance checks.
- [ ] Keep docs, schemas, tests and implementation synchronized as contracts evolve.

## Completion rules

- A phase is complete only when its linked issue acceptance criteria are satisfied and verification evidence is recorded.
- Documentation-only progress must not be reported as shipped runtime capability.
- Do not check a task as complete because an interface, route constant, directory, placeholder or test fixture exists.
- A failed or blocked acceptance criterion remains open with its exact cause and a recovery path.
- Update the relevant issue, this roadmap and the owning README/specification in the same coherent change.
- Avoid branch names, temporary task identifiers and transient commit hashes in this roadmap. GitHub issues are the durable task references.
