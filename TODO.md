# Simplify MVP Roadmap

This is the active product and implementation roadmap for Simplify. Each phase links to a detailed GitHub issue; the issue is the execution record for its acceptance criteria, design details, implementation tasks and verification evidence.

Simplify is a developer platform for discovering, inspecting, composing, publishing and installing reusable software assets. The public asset vocabulary remains UI components, blocks, logic, integrations, recipes and templates. Libraries group assets. Recipes are first-class assets that compose independently usable assets and provide structured usage documentation.

## Non-negotiable MVP constraints

- GitHub is the source of truth for source code, manifests and repository history during the MVP.
- Simplify owns asset identity, organization ownership, validation, discovery, preview, publication records, immutable distribution and installation.
- Each Simplify organization connects a GitHub account as its GitHub integration; repositories are selected as source targets for individual publication operations.
- Publishing is explicit through Studio, CLI or configured GitHub Actions. Every release records its selected repository, declared manifests and exact immutable commit; ordinary pushes do not automatically synchronize or publish assets.
- Production registry discovery must not scan local/server filesystems or recursively scan repositories for arbitrary manifests. It reads explicit manifest paths at a pinned GitHub commit.
- `packages/ui` is Simplify's own platform UI/design system. It is not an automatically discoverable or publishable registry asset.
- Recipes are assets. They reference and compose other assets without copying their source and include structured documentation for setup, configuration, relationships, usage, customization, security and upgrades.
- Preview is a mandatory publication/discovery capability appropriate to each asset kind. Untrusted preview content requires isolation.
- Simplify organizations own assets, libraries, recipes, GitHub account connections and publication records. GitHub OAuth identity, organization GitHub account connection, GitHub App installation authorization and Simplify membership are separate.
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

- [x] Update the repository's product overview and product scope to position Simplify as an asset discovery, composition, publishing and installation platform. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))
- [x] Define GitHub as the canonical MVP source for source code, manifests and repository history. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))
- [x] Define organization-first ownership, public discovery and the separate authenticated Studio experience. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))
- [x] Define the no-filesystem-discovery rule and the platform UI versus registry asset boundary. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))
- [x] Record recipes as first-class assets and preview as a required platform capability. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))
- [ ] Reconcile every older architecture decision, specification and package boundary with the current product contract. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))
- [x] Remove or explicitly supersede contradictory user-scoped workspace and dark-only statements. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))
- [ ] Verify that all public documentation describes implemented behavior accurately and distinguishes target behavior from shipped functionality. ([#14](https://github.com/the-mindful-dude/simplify/issues/14))

## Phase 1 — Extensible asset and source contracts

Tracking: [#15 — Define extensible asset contracts and GitHub-backed registry source resolution](https://github.com/the-mindful-dude/simplify/issues/15)

- [x] Document the common asset contract and preserve the existing asset vocabulary. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Document publisher-qualified identity while retaining stable category/name asset IDs. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Specify manifest-declared repository paths as the only production ingestion scope. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [ ] Evolve the schema with type-specific, schema-validated extensions. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Validate selected asset manifests against the canonical asset JSON Schema before reading their declared files. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Resolve implementation entries, preview entries, documentation references and installer source files only through safe manifest-relative paths. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Enforce per-manifest, aggregate manifest, per-file, aggregate source-size and total source-reference limits during ingestion. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Bound concurrent source reads and deduplicate repeated repository paths within a publication bundle. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Compute SHA-256 integrity digests and byte sizes for source files resolved at the selected immutable commit. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [ ] Add manifest compatibility/migration behavior and validation fixtures. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Define a provider-neutral immutable repository source contract and implement the GitHub App adapter for revision resolution and commit-pinned file reads. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [ ] Remove production filesystem registry discovery and retain local filesystem fixtures only for explicit test/tooling use. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Persist validated manifests and source files as immutable PostgreSQL artifacts with per-file and aggregate integrity verification. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Create organization-owned publication/version records with transactional idempotent retries and explicit same-version content conflicts. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Preserve repository, account-connection, ref, commit, actor and publication timestamp provenance in each durable version record. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [x] Retrieve a published version and its original files from PostgreSQL without contacting GitHub. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))
- [ ] Add contract tests proving new asset types do not require hardcoded core registry branches. ([#15](https://github.com/the-mindful-dude/simplify/issues/15))

## Phase 2 — First-class recipes and structured documentation

Tracking: [#16 — Make recipes first-class composable assets with structured usage documentation](https://github.com/the-mindful-dude/simplify/issues/16)

- [x] Document recipes as assets that compose other independently published assets. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Define the AI-agent example with a chat block, durable logic, provider integration and persistence integration. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Define the required structured recipe documentation sections. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Add schema-validated recipe composition metadata for ordered asset roles, capability bindings, alternatives, configuration inputs and declarative setup. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Require structured documentation sections on recipe manifests and reject recipe-only metadata on other asset kinds. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Validate recipe-local component references, capability bindings and alternatives, duplicate configuration/setup declarations, and secret example safety. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Resolve required recipe components and bound optional providers through the shared SemVer dependency graph, including cross-composition cycle detection. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Generate one installation plan for the recipe and its resolved assets, including selected component versions, capability bindings, configuration inputs and declarative setup. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Render structured documentation and architecture relationships in public asset pages, including version-bound composition, capability bindings, configuration and setup. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Add source, documentation, examples and preview metadata for the complete reference recipe dependency closure, with tests for every manifest-declared artifact path and end-to-end dependency resolution. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [ ] Publish a complete reference recipe whose dependencies are independently installable. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))
- [x] Track recipe composition, selected component versions and configuration/setup provenance in the project lockfile. ([#16](https://github.com/the-mindful-dude/simplify/issues/16))

## Phase 3 — Organization ownership and authorization

Tracking: [#21 — Implement organization-first identity, membership and authorization](https://github.com/the-mindful-dude/simplify/issues/21)

- [x] Establish the organization as the asset, library, recipe, GitHub account integration and publication ownership boundary. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Separate GitHub identity linking from GitHub App installation authorization. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Specify organization, membership, role, organization GitHub account connection and publication provenance boundaries. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Implement the framework-independent membership/role authorization domain, invitation acceptance, owner safeguards and transaction-bound audit events. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Expose authenticated member directory, verified-account invitation, role change, member removal, pending invitation listing and session-bound invitation acceptance APIs. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Add Studio member administration and pending invitation acceptance with role-aware controls and actionable failure states. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Refresh the organization directory after membership changes and invitation acceptance so revoked or changed access is reflected immediately in Studio. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Distinguish pending-invitation cancellation from active membership removal in the durable organization audit stream. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Extend PostgreSQL queries and integration coverage for account lookup, member directory, invitation lifecycle, acceptance and revocation. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Persist organizations, memberships, roles and membership audit events through PostgreSQL with transaction-bound writes. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Persist authenticated user identities, sessions, OAuth accounts and verification records through the server-only Better Auth/Drizzle adapter. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Add registry API RS256/JWKS bearer-token verification and a session-derived organization permission snapshot endpoint. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Add the Better Auth Next.js route adapter, GitHub sign-in entry point, protected Studio entry, short-lived registry API token exchange and public JWKS endpoint. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Implement private-by-default organization/asset visibility, owner/admin-only visibility changes, durable transition audit events and globally unique public publisher-qualified asset identities. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [ ] Complete publisher namespace lifecycle and organization-owned asset continuity across member removal or departure. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [ ] Implement server-side permission checks for asset editing, GitHub account connection management, publishing and private reads. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Enforce session-derived `github.account.read` and `github.account.disconnect` permissions on GitHub connection inspection, repository discovery and disconnect API routes. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [ ] Make organization-owned assets survive member removal or departure. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Replace the authenticated Studio's placeholder identity panel with a PostgreSQL-backed organization directory and create-organization flow; derive creator identity exclusively from the Better Auth session. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [ ] Replace remaining fixture-backed workspace assumptions with organization context. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [x] Persist membership audit events atomically with membership changes. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [ ] Add audit events for GitHub account connection changes and publication ownership changes. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))
- [ ] Add cross-organization authorization and revoked-membership tests. ([#21](https://github.com/the-mindful-dude/simplify/issues/21))

## Phase 4 — GitHub account integration and explicit publishing

Tracking: [#17 — Implement organization GitHub account integration and explicit repository publishing](https://github.com/the-mindful-dude/simplify/issues/17)

- [x] Specify the organization-level GitHub account connection and separate repository-selection/provenance contracts. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Specify explicit publication, exact commit resolution, idempotency and immutable release behavior. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [ ] Implement authorized GitHub account connect, inspect, reconnect and disconnect workflows for a Simplify organization. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Expose authenticated, organization-authorized GitHub connection inspection, installation repository discovery and disconnect endpoints with role-specific permissions and private no-store responses. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Implement the authorized GitHub App installation initiation and callback API with hashed, expiring, one-time state, callback-time membership revalidation and server-side installation identity verification. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Implement provider-level repository discovery through the connected organization account and verified GitHub App installation; PostgreSQL connection storage is composed through the private server-persistence boundary, while HTTP organization authorization remains separate integration work. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Implement publication-scoped repository/ref selection and stable repository identity checks without creating permanent repository-to-organization links. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Resolve branch, tag and selected Release tag refs to exact commit SHAs; read only explicitly declared manifest paths at that immutable commit. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Implement the authenticated single-asset publication API with server-derived actor identity, `assets.publish` authorization, explicit repository/ref/manifest selection and stable idempotent/conflict responses. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [ ] Integrate Studio, CLI and configured GitHub Actions with the publication API. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Implement provider-level installation suspend, deletion and revalidated unsuspend event handling across organizations sharing an installation; keep disconnected organizations disconnected. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Define retryable webhook delivery claims, completed-delivery deduplication and stale processing-claim reclamation in the in-memory and PostgreSQL adapters. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Restrict stable release candidates to tag creation and published, non-draft, non-prerelease releases; exclude ordinary pushes and branch creation. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Persist GitHub account connection lifecycle fan-out and webhook delivery claims atomically in PostgreSQL; verify shared installation IDs, transaction rollback and durable claims against a real database. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [x] Wire production registry API installation lifecycle handling to the PostgreSQL stores, fail startup when required production configuration is missing and close persistence on shutdown. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [ ] Process GitHub Release/tag events only when an explicit organization publication policy enables them. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [ ] Ensure duplicate and out-of-order events cannot create duplicate releases or regress publication state. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [ ] Handle account disconnect, installation revocation and repository lifecycle changes without rewriting historical provenance. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [ ] Provide account connection health, publication history, retry and failure diagnostics in Studio. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))
- [ ] Verify GitHub account access, App installation access and Simplify organization authorization independently. ([#17](https://github.com/the-mindful-dude/simplify/issues/17))

## Phase 5 — Mandatory isolated preview system

Tracking: [#18 — Build the mandatory isolated asset preview system](https://github.com/the-mindful-dude/simplify/issues/18)

- [x] Define type-appropriate previews for UI, blocks, logic, integrations, recipes and templates. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [x] Define the preview security boundary and isolation requirements. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Implement preview descriptors and version-bound preview artifacts. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Implement isolated preview execution with resource, time and network limits. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Add interactive visual previews for components and blocks. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Add composed previews for recipes and templates. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Add contract harnesses or controlled demonstrations for logic and integrations. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Require preview validation during publication. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Add accessible controls, meaningful error states and reduced-motion support. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Test malicious preview content, timeout, network policy and session isolation. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))

## Phase 6 — Hosted registry API and distribution

Tracking: [#19 — Implement the public registry API and GitHub-backed distribution layer](https://github.com/the-mindful-dude/simplify/issues/19)

- [x] Define the API/source boundary and public versus private access requirements. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Document the shared versioned public API, resource surface, caching, errors and authorization requirements. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Define the mutable discovery projection versus immutable version/artifact separation. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [ ] Implement the versioned public API for search, assets, versions, libraries, publishers and recipes. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Resolve explicit GitHub publication sources and manifest-declared files at immutable commits through the authenticated publication workflow. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Implement immutable PostgreSQL artifact storage, transactional version creation and file/aggregate integrity verification. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Implement anonymous immutable version reads and public version history gated by explicit organization/asset visibility; private assets return the same not-found response as absent versions. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Implement anonymous public asset detail projections for the latest explicitly public version. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Implement anonymous public asset catalog reads over the latest explicitly public version, with case-insensitive search, category/publisher filters, metadata-only projections and stable keyset pagination. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [ ] Implement dedicated publisher, library and recipe pages plus advanced catalog ranking and additional compatibility filters. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Implement organization-authorized immutable version reads from PostgreSQL with `private_assets.read`, integrity verification, uniform not-found responses and private no-store caching. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [x] Implement organization-scoped publication history with metadata-only summaries and stable timestamp/ID keyset pagination. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [ ] Implement preview metadata and preview session/artifact delivery. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [ ] Implement pagination, cache validators, rate limits and stable error contracts. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [ ] Publish machine-readable API documentation. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))
- [ ] Remove filesystem-root assumptions from production registry transport. ([#19](https://github.com/the-mindful-dude/simplify/issues/19))

## Phase 7 — Remote CLI and installation experience

Tracking: [#20 — Connect the Simplify CLI to the remote registry and provide copy-paste installation](https://github.com/the-mindful-dude/simplify/issues/20)

- [x] Preserve the existing project detection, installation planning and safe file operation foundation. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [x] Implement the hosted HTTP registry client for public catalog search, publisher-qualified asset lookup, immutable version retrieval and integrity-verified source-file reads; retain local source-v1 access only as an explicit authoring/fixture transport. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [x] Implement public `simplify search`, publisher-qualified `simplify info` / `simplify view`, and `simplify add` entry points over the configured hosted registry. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [x] Expose cursor-paginated public catalog pages through the registry client and CLI; resolve unqualified asset identity across pages and reject repeated or malformed cursors. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Implement complete publisher-qualified dependency identity and version-range resolution across the dependency graph. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Generate copyable commands on every installable asset and recipe page. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Support anonymous installation of public assets and scoped authorization for private assets. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Resolve asset and recipe dependency graphs from the remote registry. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Verify content integrity before applying installation. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Preserve package/source/hybrid modes, conflict detection, safe writes, rollback and lockfile tracking. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Implement authorized publishing from a local project or CI workflow. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Ensure CLI documentation and website commands remain consistent. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))

## Phase 8 — Public discovery and authenticated Studio

Tracking: [#22 — Build separate public discovery and authenticated Studio experiences](https://github.com/the-mindful-dude/simplify/issues/22)

- [x] Define public discovery without authentication and a separate authenticated Studio. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Scope the authenticated application shell to `/studio`; keep public routes and sign-in outside the Studio shell. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Implement the standalone public landing page with responsive, token-driven Cocoa styling and reduced-motion-aware interaction. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Remove the decorative hero rail, restore accessible mobile navigation at narrow breakpoints, add progressive viewport-entry motion with reduced-motion fallbacks, and cover homepage navigation/content contracts with component tests. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Implement anonymous API-backed Explore with search, category/publisher filters and cursor pagination. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Harden Explore's public catalog boundary with runtime record validation, URL filter normalization, correct all-category form semantics, route loading/error boundaries and regression coverage; wire the web runtime to the registry API in Compose. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Implement a public asset detail route over the latest explicitly public immutable version. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [ ] Implement publisher, library and recipe detail pages with complete structured documentation and previews. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Render published README, changelog and examples from the selected immutable version with a safe Markdown subset; expose version history and version-pinned artifact inspection commands. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [x] Display version-bound preview declarations and scenarios without executing untrusted preview content. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Implement isolated interactive preview sessions and composed recipe/template previews. ([#18](https://github.com/the-mindful-dude/simplify/issues/18))
- [ ] Generate copyable, working installation commands after the remote CLI and dependency resolver are implemented. ([#20](https://github.com/the-mindful-dude/simplify/issues/20))
- [ ] Implement Studio organization selection and organization-scoped navigation. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [ ] Implement asset, library, recipe, GitHub account settings, repository selection and release management surfaces. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [ ] Remove dead navigation routes and implement real empty/loading/error/blocked states. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))
- [ ] Add responsive browser tests for public and authenticated route groups. ([#22](https://github.com/the-mindful-dude/simplify/issues/22))

## Phase 9 — Multiple themes

Tracking: [#23 — Introduce multiple named themes with Cocoa as the default](https://github.com/the-mindful-dude/simplify/issues/23)

- [x] Preserve Cocoa / Burnt Apricot as the default platform theme. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [x] Define theme identity separately from light/dark appearance mode. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [x] Implement canonical theme token data and deterministic generation with generated CSS and typed theme exports. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [x] Add a complete Graphite palette alongside the default Cocoa theme, with shared semantic status roles. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [ ] Ensure all components consume semantic tokens only. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [ ] Add separate persistence for theme and appearance mode. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [ ] Prevent hydration flashes and preserve the user's explicit choice. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [ ] Verify contrast, focus, state colors and reduced-motion behavior across themes. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))
- [ ] Add theme selection to public pages and Studio. ([#23](https://github.com/the-mindful-dude/simplify/issues/23))

## Phase 10 — Enforced architecture and end-to-end quality

Tracking: [#24 — Enforce module boundaries, asset isolation and end-to-end quality gates](https://github.com/the-mindful-dude/simplify/issues/24)

- [x] Document logic, integration, presentation, transport and persistence isolation. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [x] Document that packages/ui is platform UI, not registry content. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [x] Document the no-filesystem-discovery rule. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Enforce dependency direction, public entry points and no circular imports. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Add tests proving packages/ui is excluded from registry ingestion. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Add tests proving production discovery cannot use filesystem directory scans. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Enforce the GitHub adapter/domain boundary. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Enforce preview isolation and no execution of untrusted code in privileged processes. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Add API, CLI, web and recipe contract integration tests. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Add browser, accessibility, security and performance checks. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))
- [ ] Keep docs, schemas, tests and implementation synchronized as contracts evolve. ([#24](https://github.com/the-mindful-dude/simplify/issues/24))

## Completion rules

- A phase is complete only when its linked issue acceptance criteria are satisfied and verification evidence is recorded.
- Documentation-only progress must not be reported as shipped runtime capability.
- Do not check a task as complete because an interface, route constant, directory, placeholder or test fixture exists.
- A failed or blocked acceptance criterion remains open with its exact cause and a recovery path.
- Update the relevant issue, this roadmap and the owning README/specification in the same coherent change.
- Avoid branch names, temporary task identifiers and transient commit hashes in this roadmap. GitHub issues are the durable task references.
