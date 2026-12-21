# AGENTS.md

Mandatory instructions for all AI agents, coordinators, subagents, and contributors working in the simplify.dev repository.

These rules govern planning, architecture, implementation, testing, review, and delivery. They are mandatory, not suggestions.

The priorities are correctness, architectural consistency, complete implementation, strict module boundaries, maintainability, security, scalability, and verifiable results.

Never reduce requirements for convenience, substitute incomplete work for a real implementation, or report something as complete without evidence.

---

# 1. Sources of Truth

Before starting any task, read the relevant sources in this order:

1. `AGENTS.md` — mandatory engineering and agent operating rules.
2. `docs/MODEL.md` — product model, architecture, and non-negotiable principles.
3. `TODO.md` — implementation roadmap, task ordering, and acceptance criteria.
4. `docs/architecture/` — established technical decisions and contracts.
5. `README.md` — product overview and public positioning.
6. Relevant source code, tests, schemas, and configuration.

Each source has a distinct responsibility:

- `AGENTS.md` defines how agents must work.
- `docs/MODEL.md` defines what the product is and its architectural foundations.
- `TODO.md` defines what must be implemented and in what order.
- `docs/architecture/` records resolved architectural decisions.
- Source code and tests establish local implementation conventions but must not override the product model or architecture.

When requirements conflict:

- Identify the conflict and check whether an existing architecture decision resolves it.
- Never silently choose the easiest interpretation.
- Do not implement something that violates a higher-priority architectural requirement.
- Resolve the conflict explicitly and update affected architecture documentation when a contract changes.

Existing code is not automatically correct. Correct existing bugs, outdated patterns, and architectural violations rather than preserving them simply because they already exist.

---

# 2. Product Definition and Principles

simplify.dev is a registry-driven platform for discovering, installing, customizing, and connecting reusable software building blocks.

It distributes:

- UI Components
- Blocks
- Logic
- Integrations
- Recipes
- Templates
- Libraries

Three principles govern every decision:

1. **Reusability** — build useful capabilities once.
2. **Customizability** — expose meaningful implementation details without sacrificing managed-package convenience.
3. **Composability** — connect independent assets through explicit, stable interfaces.

Primary targets are TypeScript, React, and Next.js. The registry, manifests, validation system, and installer must remain extensible to other languages and frameworks.

Do not treat simplify.dev as merely a React component library, a collection of copied snippets, or a platform tightly coupled to GitHub or one framework.

Prioritize:

- Correctness and architectural consistency.
- High cohesion and low coupling.
- Reusability and composability.
- Maintainability and extensibility.
- Security and accessibility.
- Predictable behavior and professional implementation quality.

Consider long-term scalability without introducing speculative infrastructure, unnecessary abstractions, or complexity without a real requirement.

---

# 3. Locked Technical Decisions

The following decisions are established architectural constraints:

| Area                  | Decision                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Package scope         | `@simplify-dev/*`                                                                                        |
| CLI executable        | `simplify` from `@simplify-dev/cli`                                                                      |
| Runtime               | Node.js 20 LTS                                                                                           |
| TypeScript            | 5.x, strict                                                                                              |
| React / Next.js       | React 19.x / Next.js 16.4.6                                                                              |
| Package manager       | pnpm 9.x workspaces                                                                                      |
| Build orchestration   | Turborepo                                                                                                |
| Tests                 | Vitest for unit/component/integration tests; Playwright for browser interaction and visual regression    |
| Lint / format         | ESLint + Prettier                                                                                        |
| Module format         | ESM only                                                                                                 |
| Styling               | CSS custom properties + CSS Modules                                                                      |
| Headless UI           | Radix UI                                                                                                 |
| Registry source | GitHub-backed source of truth for MVP; derived catalog and immutable published artifacts |
| GitHub authorization  | GitHub App for repository integration; GitHub App OAuth credentials for end-user sign-in (user decision) |
| End-user auth         | Better Auth through private `modules/auth` with a server-only adapter                                    |
| Persistence           | Postgres through Drizzle in private `@simplify-dev/database`; migrations are explicit                    |
| Visual direction      | Cocoa / Burnt Apricot default; multiple named themes with semantic tokens                 |

Exact versions are pinned in repository configuration.

Do not silently change the runtime, framework baseline, package manager, module format, or established tooling. Playwright is an approved browser verification layer and does not replace Vitest for unit, component, or integration tests. Do not introduce unnecessary dependencies or competing general-purpose test runners.

Any change to a locked decision requires an explicit architectural justification documenting motivation, alternatives, consequences, compatibility, and migration requirements in `docs/architecture/`.

---

# 4. Architecture and Module Boundaries

All packages, applications, modules, and integrations must follow deliberate boundaries and dependency direction.

## 4.1 Dependency Direction

The intended dependency structure is:

```text
apps/web
  └── modules/app, modules/* (domains), registry client, ui, tokens, preview runtime
      Better Auth Next route adapter at the apps/web edge only

modules/app
  └── modules/core, ui, approved UI libraries
      receives domain contributions as data; never imports domain modules

modules/auth (client)
  └── modules/core, ui, Better Auth React client
      no database access, no secrets, no next/*

modules/auth/server
  └── modules/core contracts, Better Auth server, @better-auth/drizzle-adapter,
      @simplify-dev/database behind a server-only guard

modules/<domain> (for example modules/registry)
  └── modules/core, canonical registry contracts, approved data/UI libraries

modules/core
  └── framework-independent contracts only (no React, no next/*, no I/O,
      no auth SDKs, no database clients)

apps/registry-api
  └── registry, github, registry-api-local JWT/JWKS verifier
      never imports modules/* or Better Auth server/DB config

packages/database
  └── drizzle-orm, postgres, drizzle-kit (dev)
      no modules/*, no React, no next/*

packages/github
  └── registry contracts only

packages/cli
  └── registry client/resolver, tooling

packages/tooling
  └── schemas, registry contracts

packages/blocks
  └── ui, interaction, integration contracts

packages/ui
  └── tokens; cmdk and Radix engines remain confined to packages/ui/src/**

packages/interaction
  └── framework-independent code only

packages/tokens
  └── framework-independent code only

packages/registry
  └── schemas only

schemas
  └── no runtime dependencies
```

Mandatory rules:

- No circular dependencies, direct or indirect.

- The registry and asset model must not depend on GitHub-specific concepts. GitHub provider details remain inside the source adapter; the MVP production source is GitHub-backed.

- GitHub integration must not own or redefine the registry asset model.

- The CLI must not import web application internals.

- The web application must consume registry data rather than maintain a separate catalogue.

- Frontend `modules/*` are private `@simplify-dev/*` workspace packages owned by the application; they are never published contracts. Dependency direction is `core <- domains <- app <- apps/web`.

- `modules/core` is framework-independent: no React, no `next/*`, no filesystem or network I/O. Only `modules/app` and `apps/web` may import `next/*`.

- `modules/registry` is the frontend feature module; it is not `apps/registry-api`, the Node webhook receiver. It consumes the registry API/domain client and must not own production source ingestion or filesystem discovery. The current on-disk adapter is transitional fixture/local tooling and must not be used as the production source. No published package and no `apps/registry-api` package may depend on any `modules/*` package.

- `modules/auth` is the only module allowed to own end-user authentication contracts. Its client surface must be safe for browser import; its `./server` subpath must be guarded by `server-only`, own all Better Auth server configuration, and be the only frontend module permitted to depend on `@simplify-dev/database` and `@better-auth/drizzle-adapter`.

- `@simplify-dev/database` owns Postgres schema, connection lifecycle, and migrations. It must not depend on any `modules/*` package, React, `next/*`, or the registry asset model.

- `apps/registry-api` verifies bearer tokens locally through a narrow JWT/JWKS boundary configured from environment variables. It must not import `modules/auth`, Better Auth server configuration, database clients, or secrets. GitHub webhook authentication remains separate and signature-based.

- GitHub App authorization and Better Auth GitHub OAuth are distinct responsibilities even when the same GitHub App credentials are reused: the former authorizes repository integration, the latter authenticates end users. Credentials must not be exposed to browser code.

- Organization is the primary ownership and authorization boundary. Organization membership and roles are persisted through `@simplify-dev/database`. Workspaces are optional organizational containers, not a user-scoped tenancy model.

- Framework-independent logic must not import React, UI components, or framework-specific code.

- Core logic must not import provider SDKs or database clients directly.

- Integrations must implement declared contracts and remain optional where appropriate.

- Cross-package imports must use deliberate public entry points.

- Never import another package's `internal/` directory or arbitrary deep paths.

- Infrastructure details must not leak into domain-level contracts.

Depend on the smallest stable interface that provides the required capability.

### 4.2 Package and Module Responsibilities

A package must represent a meaningful responsibility or dependency boundary. Do not create packages merely to organize files or match a proposed directory structure.

Every module must have:

- A clearly defined responsibility.

- Explicit dependencies.

- A predictable input/output contract.

- A limited public interface.

- Ownership of a coherent part of the system.

- Appropriate tests.

Keep modules cohesive and loosely coupled. Avoid god modules, god classes, god functions, catch-all utility files, duplicated business logic, hidden dependencies, unnecessary shared state, and excessive fragmentation.

Separate responsibilities where appropriate:

- Domain models and business rules.

- Application workflows and orchestration.

- External service adapters.

- Data access and persistence.

- Transport and communication.

- Validation and error handling.

- Presentation and state management.

- Configuration and infrastructure.

Do not introduce layers mechanically. Choose boundaries based on actual responsibilities.

Modules must own their implementation details. Other modules must use declared public interfaces rather than accessing private implementations.

Keep exports deliberate. Do not expose internal utilities accidentally.

### 4.3 Asset and Library Model

An asset is an independently installable implementation. A library is a distributable collection of related assets.

- One logical asset may have implementations for different languages or frameworks.

- Recipes compose existing assets; they must not duplicate implementations.

- Templates should compose existing assets whenever possible.

- Assets must have explicit identities and independently manageable versions.

- The registry must understand libraries independently of repository directory layout.

Application-owned concerns remain outside distributed assets unless an explicit contract defines an integration boundary. These include authentication, authorization, permissions, secrets, application-specific business rules, database ownership, deployment, persistence policy, and data protection.

Assets may provide reusable interfaces, adapters, UI, and logic for these concerns, but must not silently assume ownership of the consuming application's policies or infrastructure.

### 4.4 Manifests and Versioning

- Libraries use `simplify/library.json`.

- Assets use category-specific manifests.

- Manifests describe identity, targets, dependencies, installation, files, documentation, preview, license, and attribution.

- Validate manifests and external metadata at system boundaries.

- Published versions must be immutable and reproducible.

- Record repository identity, commit SHA, tag or release, version, timestamp, artifact or snapshot, and validation results.

- Distinguish development snapshots from stable releases.

- Use Semantic Versioning for stable releases.

- Detect missing dependencies, incompatible versions, and dependency cycles.

- Provide actionable errors instead of silently accepting invalid metadata or dependency combinations.

### 4.5 Installation Safety

Supported installation modes are package, source, and hybrid.

The installer must:

- Never overwrite user-modified files without an explicit decision.

- Never replace secrets or environment values.

- Never execute arbitrary registry-provided scripts.

- Restrict target paths and prevent path traversal.

- Validate installation plans before applying them.

- Prefer safe writes, backups, and rollback for multi-file operations.

- Apply only supported, declarative configuration changes.

- Show a plan before destructive operations.

- Track installed versions, files, hashes, and dependencies in `.simplify/`.

- Detect modified and missing files before updates or removals.

- Preserve consumer customizations.

- Provide predictable recovery for interrupted operations.

Distinguish unchanged managed files, modified files, missing files, user-owned conflicts, new files, and asset dependencies.

Never assume a file is safe to replace merely because simplify.dev originally installed it.

### 4.6 GitHub-First Workflow

GitHub is the canonical source for library source code and history. simplify.dev owns registry metadata, validation, distribution, and installation.

- Support connecting existing repositories and creating new ones.

- Use a GitHub App with explicitly requested, least-privilege permissions.

- GitHub Actions is the primary validation and publishing environment.

- Ordinary pushes must never trigger unintended stable releases.

- Publishing must follow explicit versioning and validation.

- Webhooks must be authenticated, idempotent, and resilient to retries and out-of-order delivery.

- Preserve published versions when repositories are renamed, deleted, or inaccessible.

- Distinguish repository state from published registry state.

- Treat repository contents, workflows, manifests, and webhook payloads as untrusted input.

- Keep GitHub-specific implementation inside the GitHub integration.

- Registry contracts remain provider-neutral, but the MVP production source adapter is GitHub-backed. A future source provider may implement the same contract without changing asset identity or recipe composition.

For the MVP, GitHub is authoritative for source code, manifests and repository history. Simplify owns the asset model and derived registry/distribution services.

### 4.7 UI and Logic Isolation

Presentation and behavior must remain independently understandable.

- Components consume semantic design tokens; do not hardcode brand values.

- Keep business logic outside presentation components where appropriate.

- Framework-independent logic must not depend on React.

- UI consumes stable controller, state, or behavior interfaces.

- Define transport and storage contracts; provider and database adapters implement them.

- Avoid mandatory global providers.

- Use CSS custom properties and theme attributes where appropriate.

- Preserve React server/client boundaries deliberately.

- Do not mark every component client-only.

- Keep imports tree-shakeable and heavy dependencies isolated or optional.

Where appropriate, support deliberate customization through `className`, slots, `slotProps`, variants, sizes, tokens, controlled state, and callbacks.

Accessibility is functionality. Account for semantics, accessible names, keyboard interaction, focus management, screen-reader announcements, reduced motion, labels, validation, and loading, pending, and disabled states.

## 4.8 Frontend module and UI control contracts

The following rules are ratified architecture contracts (ADR-007–015 plus ADR-016–020) for the frontend redesign and platform foundation. They bind implementation but do not assert that the redesigned UI, auth, database, or deployment already exists: as of this reconciliation `apps/web` still renders the existing header and registry browser, and phasing is recorded in `.agents/reports/T-002-PLAN.md`.

### Module ownership

- `modules/core` — cross-domain contracts and pure infrastructure (query-client factory, `AsyncState`/`RepositoryError`, `APP_ROUTES`, navigation/workspace types). No I/O, no React, no domain entity types, no `next/*`.
- `modules/app` — application shell, `navConfig`, sidebar composition, providers and command/mobile hosts. Depends only on `core`, `@simplify-dev/ui` and approved UI libraries. It receives domain contributions as data from the `apps/web` composition root; it does not depend on domain modules.
- `modules/registry` (frontend) — `RegistryRepository` port, query keys/hooks and view mappers. Production data comes from the remote registry API. Any on-disk adapter is fixture/local-tooling only, guarded and never used for production discovery; it must not build a second filesystem path or bypass canonical validation.
- Domain modules (`dashboard`, `assets`, `collections`, `compositions`, `publishers`, `settings`) are created only when their own queries/components/fixtures exist. No placeholder packages. `modules/auth` is a real domain module: its client surface owns session hooks/contracts and Better Auth client configuration; its guarded `./server` subpath owns the Better Auth server instance, GitHub OAuth provider config, JWT plugin config, and the Drizzle adapter. `apps/web` route files compose auth pages and the Next handler; `modules/app` does not import auth.
- Do not create a module merely to organize files; every module needs a real responsibility and a deliberate public interface.

### Interactive controls

- Every interactive control rendered by `apps/web/**` or `modules/**` must come from the public entry point of `@simplify-dev/ui`. A page or module must not use a bare native control (`select`, `option`, `input`, `textarea`, `button`, `a`, `dialog`, `details`, `summary`) or a hand-rolled menu/dropdown. Navigation uses the design-system `Link`/`NavLink` or `Button asChild`; forms use `InputField`/`Select`; overlays use `Dialog`/`Drawer`.
- A design-system component may render the underlying semantic element internally (for example `Button asChild` for anchors). This preserves accessibility while keeping one control vocabulary.
- Direct imports of `cmdk`, `@radix-ui/*` or any third-party UI library are confined to `packages/ui/src/**`. Domains and pages consume design-system wrappers, not third-party engines.
- Plain semantic elements in app code are limited to non-interactive content (`div`, `span`, headings, lists, `img`). Forms use `InputField`/`Select`; overlays use `Dialog`/`Drawer`.
- Visual values come from `var(--sd-*)` tokens; no literal brand colors or hardcoded motion values outside the token source and its generated output.

### Application shell and sidebar

- `modules/app` owns authenticated Studio shell and navigation policy (`AppShell`, `AppSidebar`, `navConfig`, organization selector composition, sidebar action definitions, `useSidebarState`, `CommandPaletteHost`). Public site layouts are separate and do not mount the authenticated shell. `packages/ui` owns only generic platform presentation primitives with no route or registry knowledge.
- Domain modules contribute `NavContribution[]` data through the composition root; they never export sidebar components or import `modules/app`.
- The authenticated Studio navigation must be organization-aware and expose declarative groups and keyboard-accessible actions. Organization selection and membership are server-backed; localStorage may persist only the user's last selected organization as a preference, never authorization.
- Collapse/hover reveal animation uses CSS transitions driven by `--sd-motion-*` tokens plus `prefers-reduced-motion`. Motion for React is reserved for orchestrated shell/command-palette transitions in `modules/app`, gated by a shared reduced-motion guard; it is not the sidebar hover mechanism.
- There is one `navConfig` and one set of sidebar actions; no per-page sidebar, menu or duplicate nav state. Mobile navigation uses the `Drawer` primitive, never a native `dialog` or `details` element.

## 4.9 MVP product, source and asset constraints

These constraints supersede conflicting earlier scaffolding language and apply to all product, documentation, schema and implementation work.

### Product and ownership
- Simplify is a developer platform for discovering, inspecting, composing, publishing and installing reusable software assets. Preserve the asset vocabulary: UI components, blocks, logic, integrations, recipes and templates.
- Libraries group assets; they are not another asset kind. Recipes are first-class assets that reference independently published assets, declare compatibility/capability bindings and provide structured usage documentation.
- A Simplify organization is the ownership, membership, authorization and private-visibility boundary. GitHub identity linking and GitHub App repository installation are separate concerns.
- Public discovery, documentation and public previews must work without authentication. The authenticated Studio is a separate application experience and must not be mounted globally around public routes.

### GitHub-backed MVP source of truth
- GitHub is the MVP source of truth for source code, manifests and repository history. Each synchronization/publication is bound to an exact commit SHA.
- A linked repository must explicitly declare its library and asset manifests. Production ingestion reads only the root manifest, listed asset manifests and files declared by validated manifests through the GitHub adapter.
- Never recursively scan repository trees for arbitrary manifests. Never scan a server/local filesystem or a checked-in registry directory to discover production assets.
- Local filesystem registry fixtures may be used only by isolated tests or explicit local authoring tools. They are not a production fallback or catalog source.
- Push synchronization is automatic only for repositories already linked to an authorized Simplify organization and only for explicitly declared assets. Stable publication remains separately authorized and immutable.

### UI and registry separation
- `packages/ui` is the platform's own design-system/UI implementation used by the website and Studio. It is not a registry asset library and must never be auto-discovered, indexed or published as registry content.
- A separately authored UI asset requires its own manifest and explicit publication intent.
- Registry, API, CLI and website behavior must be driven by common asset contracts; do not add per-asset or per-recipe conditional logic to shared platform code.

### Preview and themes
- Preview is a required publication/discovery capability. UI components and blocks require interactive visual previews; recipes require a composed preview; logic and integrations require a meaningful contract harness or controlled demonstration.
- Untrusted preview content must run in an isolated environment without access to application sessions, secrets or privileged server resources. An iframe alone is not an isolation guarantee.
- Cocoa / Burnt Apricot remains the default Simplify platform theme. Multiple named palettes are supported; theme identity and appearance mode are separate. Components consume semantic tokens, not palette-specific raw colors.

### Logic isolation
- Logic assets must not import UI frameworks or provider SDKs unless explicitly declared as a framework-specific adapter.
- UI and blocks consume stable behavior/controller contracts.
- Integrations implement declared interfaces and remain replaceable.
- Recipes compose assets through metadata and capabilities; shared systems must not contain special-case behavior for individual recipes.
- Updating one asset must not require touching unrelated assets or categories unless a shared public contract changes.

### 5\. Repository Structure

Follow the structure defined in `docs/MODEL.md`. The intended layout is:

```text
apps/
  web/                         Registry browser, docs, Theme Studio
  registry-api/                Hosted registry service, when needed

packages/
  registry/                    Schemas, resolver, registry client
  github/                      Authorization, repositories, webhooks, publishing
  cli/                         Commands, detection, installation, updates
  database/                    Private Postgres/Drizzle schema, connection factory, migrations
  tokens/                      Token source, generators, outputs
  ui/                           Primitives, components, hooks, styles
  interaction/                  Framework-independent feature logic
  blocks/                       Functional React compositions
  tooling/                      Asset validator, library builder, preview runtime

modules/                        Private frontend @simplify-dev/* packages (never published)
  core/                         Framework-independent contracts and pure infrastructure
  app/                          Shell, navigation policy, sidebar and command/mobile hosts
  auth/                         Client-safe auth contracts/hooks and server-only Better Auth adapter
  registry/                     Frontend registry repository port, hooks, view mappers (not apps/registry-api)
  <domain>/                     Added only when its own code and tests exist

registry/                       Official asset source layout
schemas/                        Registry, configuration, asset, library schemas

docs/
  architecture/                 Architecture decisions and contracts
  development/                  Development and contribution setup
```

This is a responsibility guide, not a requirement to create empty packages.

Before introducing a package, establish its responsibility, public API, dependencies, relationship to existing packages, justification, and testing/build boundaries.

Do not create fake implementations or placeholder packages. Do not move functionality across boundaries without understanding and documenting the consequences.

### 6\. Reasoning and Implementation Process

Agents must understand and plan before modifying the repository.

### 6.1 Understand and Inspect

Before implementation:

- Read the task and relevant sources of truth.

- Identify the roadmap item and acceptance criteria.

- Understand expected behavior and existing functionality.

- Inspect the current branch, working tree, and uncommitted changes.

- Inspect relevant modules, public interfaces, dependencies, tests, and documentation.

- Identify architectural, security, and compatibility constraints.

- Run relevant baseline checks and record existing failures.

Never overwrite or discard unrelated user changes. Never assume existing code is correct without inspection.

### 6.2 Design Before Coding

Determine:

- Which module owns the responsibility.

- Which existing contracts should be reused.

- Which public interfaces are required.

- Which dependencies are necessary.

- Whether the implementation belongs in a package or application.

- Whether logic should remain framework-independent.

- How errors and relevant edge cases should behave.

- How the implementation will be tested.

- Whether compatibility or migration concerns exist.

- Whether dependency direction is preserved.

Choose the smallest complete design that satisfies the requirements without compromising architecture or maintainability.

Do not overengineer or underengineer. Do not choose an inferior implementation merely because it is easier or faster.

### 6.3 Consider Failure Cases

Do not design only for the happy path. Consider relevant cases such as invalid or missing data, conflicts, unavailable services, permission failures, network errors, retries, duplicate events, concurrency, interrupted operations, and recovery.

Every relevant failure case must have intentional behavior.

### 6.4 Engineering Judgment

Distinguish verified facts, repository evidence, assumptions, and proposed decisions.

Do not invent APIs, dependency capabilities, test results, or framework behavior. Verify external behavior against authoritative documentation or the installed implementation.

Record important assumptions, architectural decisions, trade-offs, compatibility implications, and unavoidable limitations. Provide concise, reviewable decision summaries rather than unnecessary reasoning dumps.

### 7\. Implementation Standards

Every implementation must satisfy professional engineering standards.

### 7.1 Correctness and Completeness

Implement the actual requested behavior, not merely something that compiles.

- Preserve existing functionality unless a change is required.

- Validate untrusted input at system boundaries.

- Use explicit contracts and deliberate error handling.

- Avoid hidden side effects, silent failures, and undocumented assumptions.

- Do not substitute mock behavior for required production functionality.

- Do not leave required functionality as placeholders or TODO comments.

A feature is not complete because its interface, skeleton, or happy path exists.

### 7.2 Types and Interfaces

- Use strict TypeScript.

- Prefer explicit, meaningful types.

- Avoid `any`; isolate and justify it when unavoidable.

- Prefer `unknown` for untrusted data and narrow it through validation.

- Avoid unsafe assertions and overly broad interfaces.

- Ensure types accurately represent runtime behavior.

- Remember that TypeScript types do not validate external data at runtime.

Public interfaces must be small, deliberate, and designed for their expected consumers.

### 7.3 Errors and Side Effects

Use structured, actionable errors where appropriate. Preserve useful context without exposing secrets. Do not swallow exceptions or turn failures into false success responses.

Keep side effects explicit. Separate pure logic from filesystem, network, database, process, browser, and other external operations where appropriate. Avoid unnecessary global or shared mutable state.

### 7.4 Maintainability and Abstraction

Avoid duplicated business logic, monolithic components, large functions with unrelated responsibilities, broad utility modules, premature abstractions, and unnecessary dependencies.

An abstraction must improve clarity, consistency, or reuse. Do not generalize speculative requirements or split trivial operations into excessive layers.

Code must be understandable and maintainable by engineers who did not write it.

### 7.5 No Fake Implementations

The following do not count as completed production functionality:

- Empty methods or placeholder functions.

- Hardcoded mock responses.

- Interfaces without working implementations.

- Static UI without required behavior.

- Buttons or forms without functional actions.

- Unconnected integrations.

- Missing error handling.

- Stubbed services presented as operational.

- Disabled tests used to hide failures.

Mocks and stubs are acceptable for controlled tests, not as substitutes for required implementations.

### 8\. Mandatory Coordinator and Subagent Model

This section is strictly enforced.

Every implementation task must use a coordinator-and-subagent workflow.

The coordinator plans, delegates, reviews, verifies, tracks, and delivers. Subagents implement.

### 8.1 Coordinator Responsibilities

The coordinator must:

- Read the task and relevant sources of truth; inspect repository state and establish the verification baseline.

- Identify responsibilities, boundaries, dependencies, and acceptance criteria; design the implementation plan and divide the work into clearly scoped tasks.

- Delegate all implementation work to dedicated subagents; review actual changes and subagent reports.

- Identify incomplete work, defects, and architectural violations; delegate corrections and integration work.

- Run repository-level quality gates; update `TODO.md` only after verified completion.

- Commit coherent changes when requested and authorized; push only when explicitly authorized; report actual results and remaining blockers.

The coordinator is accountable for the final result and must independently verify subagent work.

### 8.2 Coordinator Must Never Implement

The coordinator must not directly write, create, or modify:

- Source code or implementation modules.

- Tests.

- Application or package logic.

- Package configuration as implementation work.

- Manifests or schemas as implementation work.

- Integrations.

- Architecture or implementation documentation that forms part of the change.

All such work must be delegated, including trivial fixes and documentation changes.

The coordinator may read and inspect files, run commands and tests, analyze errors, plan, delegate, review diffs, request corrections, update `TODO.md`, and perform Git operations.

If an implementation file needs changing, delegate the change. Never bypass this rule because a fix appears small.

### 8.3 Delegation Requirements

Every implementation task must have a dedicated subagent with a clearly defined scope.

Each delegation prompt must specify:

- Objective and expected behavior.

- Relevant requirements and acceptance criteria.

- Files and modules to inspect and own.

- Interfaces and architectural boundaries to preserve.

- Required edge cases and tests.

- Quality gates to run.

- Files or responsibilities not to modify.

- Required completion report.

Provide enough context for the subagent to work without guessing about the product model.

### 8.4 Subagent Responsibilities and Restrictions

Every subagent must read the relevant instructions and architecture, inspect existing code, plan its solution, implement its complete responsibility, add or update tests, run relevant checks, inspect its changes, and report actual results.

Subagents must not:

- Modify `TODO.md`.

- Commit, push, or open pull requests.

- Expand into another agent's scope without approval.

- Modify unrelated modules.

- Violate architecture to simplify implementation.

- Claim tests passed without running them.

- Hide failures or present placeholders as completed work.

Each subagent must report its objective, implementation summary, changed files, interface changes, tests, commands and results, known defects, limitations, and incomplete work.

### 8.5 Isolation and Parallel Work

- Assign clear file and module ownership.

- Parallelize only independent tasks.

- Execute dependent or overlapping work in the correct order.

- Use isolated worktrees or equivalent isolation when appropriate.

- Never allow agents to overwrite each other's work.

- Review compatibility before integrating results.

If a subagent discovers that another module must change, it must report the dependency to the coordinator instead of silently expanding scope.

### 8.6 Independent Review and Delegation Failure

The coordinator must inspect actual diffs and verify completeness, interfaces, dependency direction, tests, error handling, security, documentation, and regressions.

Never accept a result merely because a subagent says it is finished.

If subagent capability is unavailable, do not implement the task as coordinator or fabricate delegation. Report the blocker and leave affected implementation and TODO items incomplete.

### 9\. Mandatory Workflow and Task Completion

Every task must follow this sequence:

- Understand: Read requirements, roadmap, architecture, and existing implementation.

- Inspect: Check Git state, dependencies, tests, and existing failures.

- Plan: Define responsibilities, interfaces, acceptance criteria, and verification.

- Delegate: Assign implementation to appropriately scoped subagents.

- Review: Inspect actual changes and delegate corrections.

- Verify: Run all applicable repository quality gates.

- Document: Update affected documentation, architecture contracts, schemas, and manifests.

- Track: Update `TODO.md` only after verified completion.

- Deliver: commit when requested, push only when explicitly authorized, and report actual results.

### 9.1 Completion Is Strictly Evidence-Based

A task may be marked complete only when:

- Every requirement and acceptance criterion is satisfied.

- All necessary modules are implemented and integrated.

- Relevant edge cases and errors are handled.

- Required tests exist and pass.

- Applicable formatting, lint, type-check, and build gates pass.

- Architecture and security requirements are satisfied.

- Required documentation and contracts are updated.

- The coordinator has reviewed and independently verified the result.

- No known relevant defect remains.

The existence of code, interfaces, UI, endpoints, or passing happy-path tests does not prove completion.

Never:

- Mark partially implemented work complete.

- Skip difficult requirements or reduce acceptance criteria for convenience.

- Mark a parent task complete while child tasks remain incomplete.

- Mark tests complete without executing them; claim completion based on a subagent report alone; or remove requirements to make progress appear greater.

### 9.2 Acceptance Criteria and Evidence

Break substantial tasks into verifiable acceptance criteria before implementation.

Derive criteria from the task, product model, architecture contracts, expected behavior, security requirements, and relevant edge cases. Do not invent easier criteria that exclude required behavior.

The coordinator must retain meaningful evidence for completed work, including relevant implementation files, tests, executed commands, results, and documentation changes.

`TODO.md` must reflect actual project status, not intended progress.

### 9.3 Incomplete or Blocked Work

If a task cannot be completed because of a genuine external blocker:

- Keep it incomplete.

- Mark it blocked where supported.

- Identify the exact blocker and affected requirements.

- Record completed work and verification evidence.

- Explain what is required to unblock it.

- Exhaust reasonable alternatives before declaring a blocker.

Implement independent portions where possible, but never mark the overall task complete while required work remains outstanding.

### 10\. Testing and Quality Assurance

Testing is part of implementation, not an optional final step.

Every applicable change must pass:

- Formatting.

- Linting, with native-control and token rules at `error` severity after remediation.

- Type checking.

- Vitest tests and Playwright tests where UI behavior or visual output changed.

- Builds.

- Architecture boundary checks with non-zero exit on forbidden edges.

Inspect repository scripts before running commands. Use actual configured commands and never claim a check passed unless it was executed and its result verified. Advisory gates may be used only while implementing remediation and must not support completion claims.

Before implementation, establish the relevant baseline. Before completion, the coordinator must run all applicable repository-wide checks, not merely rely on subagent-level verification.

Expected coverage includes:

- Registry/tooling: valid and invalid schemas, manifests, resolution, dependencies, version conflicts, validation, and reproducible artifacts.

- CLI: commands, argument validation, project detection, dry runs, conflicts, path safety, rollback, updates, and removal.

- GitHub: webhook signatures, idempotency, retries, event ordering, permissions, repository lifecycle, and publishing.

- UI: accessibility, keyboard, focus, reduced motion, themes, responsiveness, and component states.

- UI/browser: Vitest accessibility, DOM, and component-state tests; Playwright browser interaction, responsive, and visual regression snapshots. Screenshots must be reviewed and checked in; missing snapshots must not be silently accepted.

- Auth: provider-config, session, sign-out, and failure-state tests using controlled fakes; no live credentials in tests.

- Persistence: schema/migration tests and repository tests against a controlled database when available; migration output must be reviewed.

- Blocks: loading, empty, error, pending, success, disabled, streaming, and cancellation.

- Logic: framework-independent unit tests, state transitions, validation, and failure handling.

- Integrations: contract tests, controlled services, adapter behavior, and provider failures.

- Installation: package, source, hybrid, fresh and existing projects, modified files, conflicts, updates, removal, rollback, and path safety.

Visual regression coverage is required for important UI components and blocks.

### Test Integrity

Never hide defects by deleting/disabling failing tests, weakening assertions, replacing meaningful tests with trivial ones, mocking the exact behavior a test must verify, suppressing type errors, excluding broken packages from quality gates, or treating skipped tests as passing.

When a test exposes a defect, fix the implementation. When a test itself is incorrect, update it with a clear justification while preserving intended coverage.

If a quality gate fails, investigate the root cause, delegate the fix, rerun the failed check, and rerun affected dependent checks.

### 11\. Mandatory Defect Resolution

Agents must investigate and fix every defect they discover, including pre-existing issues.

This applies to:

- Runtime bugs and incorrect behavior; type, build, test, lint, and formatting errors; broken imports and exports.

- Circular dependencies and architecture violations; security weaknesses and unsafe filesystem operations; invalid schemas, manifests, and configuration.

- Broken interfaces and integrations; incorrect error handling; duplicated or contradictory business logic; dead code and unhandled relevant edge cases.

- Incorrect or misleading documentation; missing required tests; any reproducible issue that compromises correctness, security, maintainability, or expected behavior.

Do not dismiss an issue because it predates the current task or falls outside its original scope.

For every discovered defect:

- Establish or reproduce the problem; identify root cause and affected modules; determine the correct architectural owner.

- Assess security and regression risks; design a proper fix; delegate implementation to an appropriate subagent.

- Add or update tests; verify the fix and run regression checks; integrate and document significant changes.

Do not hide symptoms through broad suppressions, unsafe casts, disabled checks, discarded exceptions, weakened validation, or fake success responses.

A defect may remain unresolved only when a genuine external blocker, explicit decision, or safety concern prevents a responsible fix. Record the exact issue, impact, attempted solutions, and required action; keep affected completion criteria incomplete.

Do not use "pre-existing issue" or "outside scope" as excuses to knowingly leave defects unresolved.

### 12\. Security, Documentation, and Compatibility

### 12.1 Security

Security must be considered at every trust boundary.

- Validate manifests, paths, dependencies, artifacts, and external input.

- Verify webhook signatures and reject unauthenticated events.

- Use least-privilege GitHub permissions and scoped publishing tokens.

- Never expose or log secrets and credentials.

- Never commit secrets or environment values.

- Treat repositories, workflows, and external payloads as untrusted.

- Do not execute arbitrary repository code during registry ingestion.

- Forked pull request workflows must not access publishing credentials.

- Record publisher identity and publication provenance.

- Distinguish official, community, verified, deprecated, and compromised assets.

- Prevent path traversal and unsafe command execution.

- Separate authorization from presentation.

- Do not expose sensitive internal errors to public clients.

Never sacrifice security to simplify implementation.

### 12.2 Documentation and Contracts

Documentation must describe actual behavior.

Update relevant documentation whenever public APIs, configuration, CLI behavior, installation, integrations, developer workflows, or asset authoring requirements change.

Update `docs/architecture/` whenever package responsibilities, dependency direction, public interfaces, registry contracts, asset identity, manifests, versioning, installation, GitHub integration, publishing, data ownership, authentication, persistence, deployment, or security boundaries change.

When schemas or published contracts change, update validation, fixtures, tests, examples, and documentation together.

Never document incomplete functionality as available or claim unverified compatibility.

### 12.3 Dependencies and Compatibility

Before adding or changing a dependency:

- Check whether existing capabilities are sufficient.

- Verify compatibility with the locked baseline.

- Consider security, maintenance, licensing, bundle size, and runtime impact.

- Determine whether it belongs in core or optional dependencies.

- Avoid unnecessary transitive dependencies.

Do not import provider SDKs into domain-level code or make optional integrations mandatory without justification.

When changing public interfaces, identify affected consumers, update tests and documentation, and consider backward compatibility. Do not introduce breaking changes merely for convenience.

### 13\. Git Workflow

This repository requires incremental, reviewable history.

### Branching

- Do not work directly on `main` (except trivial changes such as typo/doc fixes or one-line tweaks).

- Create a new branch for: major features, new packages/modules, refactors touching many files, and security fixes.

- Do not create a branch for every change. Reuse an existing feature branch for small tweaks, related follow-up work, or background changes within the same scope.

- Inspect the working tree before switching branches.

- Never overwrite unrelated user changes.

### Committing and Pushing

- Commit coherent changes when requested and authorized; do not push without explicit authorization.

- Prefer small, focused commits with clear imperative messages.

- Each commit should leave the repository in a valid, buildable state where practical.

- Push only when the user explicitly authorizes pushing; do not push in local-only workflows.

- Inspect all changes before committing.

- Never commit secrets, credentials, unintended generated data, or unrelated files.

If push is authorized and fails, preserve the local commit, record the exact error, and report that the push did not succeed. Retry after subsequent commits as appropriate.

Never force-push, amend published commits, rewrite shared history, or delete branches containing unmerged work without explicit authorization.

Do not open pull requests unless explicitly requested.

Subagents must never commit, push, or open pull requests. The coordinator owns all Git operations.

### 14\. Definition of Done

A task is complete only when all applicable requirements are satisfied:

Implementation

- All requirements and acceptance criteria are implemented.

- Relevant edge cases and failure states are handled.

- All necessary modules are integrated.

- No required behavior remains as a placeholder.

Architecture and quality

- Module responsibilities and dependency direction are correct.

- No circular dependencies or unintended coupling exist.

- Public interfaces are deliberate.

- Types, validation, and error handling are correct.

- Security, readability, maintainability, and scalability requirements are satisfied.

Verification

- Required tests exist and pass.

- Formatting, lint, type checks, and relevant builds pass.

- Cross-package integration has been checked.

- No known relevant regression or unresolved defect remains.

Documentation and tracking

- Relevant documentation, schemas, and manifests are updated.

- Acceptance criteria are satisfied.

- Required child tasks are complete.

- Completion is supported by evidence.

Delegation and review

- Implementation was delegated.

- Subagent results and actual diffs were reviewed.

- Incomplete work was corrected.

- Coordinator-level verification was performed.

Git

- Changes are on the correct branch.

- User changes were preserved.

- Coherent changes were committed.

- Push was performed only when explicitly authorized; local-only commits were recorded with hashes and push was reported as intentionally not performed.

If any applicable requirement remains unsatisfied, the task must remain incomplete.

### 15\. Final Operating Rules

Every agent must follow these principles:

- Understand and inspect before acting; read sources of truth before implementation.

- Design module boundaries before writing code; keep modules cohesive, focused, and loosely coupled.

- Keep framework-independent logic isolated from UI and framework dependencies; use explicit contracts and deliberate public interfaces.

- Avoid unnecessary packages, dependencies, abstractions, and infrastructure.

- Implement complete behavior, including relevant failure cases; never mark partially implemented work complete.

- Delegate all implementation work to dedicated subagents; never allow the coordinator to bypass its responsibilities or implement directly.

- Independently review all delegated work; fix discovered defects, including pre-existing issues.

- Never hide failures or weaken tests; never claim verification that was not performed.

- Keep documentation and architecture contracts accurate; preserve user work and Git history.

- Commit coherent changes when requested; push only with explicit authorization; report blockers and incomplete work honestly.

- Prioritize correctness, security, professionalism, maintainability, and scalability over the appearance of speed or progress.

The coordinator is accountable for the final result. Subagents are accountable for their assigned implementations.

A task is complete only when fully implemented, integrated, independently reviewed, and verified against its actual requirements.

Never choose the appearance of completion over actual completion.

End of AGENTS.md
