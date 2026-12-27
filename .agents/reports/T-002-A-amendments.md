# T-002-A amendments — exact replacement language for Phase 0

Status: coordinator transcription of the architect review plus user overrides. Apply in T-003. Where the architect recommended a different option than the user chose, the user decision wins and is called out.

## AGENTS.md

### Section 3 locked decisions table (replace lines 84-99)

```md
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
| Registry distribution | Static versioned metadata and artifacts first                                                            |
| GitHub authorization  | GitHub App for repository integration; GitHub App OAuth credentials for end-user sign-in (user decision) |
| End-user auth         | Better Auth through private `modules/auth` with a server-only adapter                                    |
| Persistence           | Postgres through Drizzle in private `@simplify-dev/database`; migrations are explicit                    |
| Visual direction      | Cocoa / Burnt Apricot, dark mode only, token-driven                                                      |
```

### Line 103 replacement

```md
Do not silently change the runtime, framework baseline, package manager, module format, or established tooling. Playwright is an approved browser verification layer and does not replace Vitest for unit, component, or integration tests. Do not introduce unnecessary dependencies or competing general-purpose test runners.
```

### Dependency diagram (replace lines 118-158)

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

### Mandatory rules additions after line 177

```md
- `modules/auth` is the only module allowed to own end-user authentication contracts. Its client surface must be safe for browser import; its `./server` subpath must be guarded by `server-only`, own all Better Auth server configuration, and be the only frontend module permitted to depend on `@simplify-dev/database` and `@better-auth/drizzle-adapter`.
- `@simplify-dev/database` owns Postgres schema, connection lifecycle, and migrations. It must not depend on any `modules/*` package, React, `next/*`, or the registry asset model.
- `apps/registry-api` verifies bearer tokens locally through a narrow JWT/JWKS boundary configured from environment variables. It must not import `modules/auth`, Better Auth server configuration, database clients, or secrets. GitHub webhook authentication remains separate and signature-based.
- GitHub App authorization and Better Auth GitHub OAuth are distinct responsibilities even when the same GitHub App credentials are reused: the former authorizes repository integration, the latter authenticates end users. Credentials must not be exposed to browser code.
- The `Workspace` contract is user-scoped once authentication exists; it must be persisted through `@simplify-dev/database` and authorized per user. Fixture-backed local workspaces are permitted only before Phase P3.
```

### Section 4.8 line 369 replacement

```md
The following rules are ratified architecture contracts (ADR-007–015 plus ADR-016–020) for the frontend redesign and platform foundation. They bind implementation but do not assert that the redesigned UI, auth, database, or deployment already exists: as of this reconciliation `apps/web` still renders the existing header and registry browser, and phasing is recorded in `.agents/reports/T-002-PLAN.md`.
```

### Section 4.8 line 376 replacement

```md
- Domain modules (`dashboard`, `assets`, `collections`, `compositions`, `publishers`, `settings`) are created only when their own queries/components/fixtures exist. No placeholder packages. `modules/auth` is a real domain module: its client surface owns session hooks/contracts and Better Auth client configuration; its guarded `./server` subpath owns the Better Auth server instance, GitHub OAuth provider config, JWT plugin config, and the Drizzle adapter. `apps/web` route files compose auth pages and the Next handler; `modules/app` does not import auth.
```

### Section 4.8 line 381 replacement

```md
- Every interactive control rendered by `apps/web/**` or `modules/**` must come from the public entry point of `@simplify-dev/ui`. A page or module must not use a bare native control (`select`, `option`, `input`, `textarea`, `button`, `a`, `dialog`, `details`, `summary`) or a hand-rolled menu/dropdown. Navigation uses the design-system `Link`/`NavLink` or `Button asChild`; forms use `InputField`/`Select`; overlays use `Dialog`/`Drawer`.
```

### Repository structure additions

```md
packages/
database/ Private Postgres/Drizzle schema, connection factory, migrations

modules/
auth/ Client-safe auth contracts/hooks and server-only Better Auth adapter
```

### Testing additions after line 810

```md
- UI/browser: Vitest accessibility, DOM, and component-state tests; Playwright browser interaction, responsive, and visual regression snapshots. Screenshots must be reviewed and checked in; missing snapshots must not be silently accepted.
- Auth: provider-config, session, sign-out, and failure-state tests using controlled fakes; no live credentials in tests.
- Persistence: schema/migration tests and repository tests against a controlled database when available; migration output must be reviewed.
```

### Quality-gate replacement for lines 786-796

```md
Every applicable change must pass:

- Formatting.
- Linting, with native-control and token rules at `error` severity after remediation.
- Type checking.
- Vitest tests and Playwright tests where UI behavior or visual output changed.
- Builds.
- Architecture boundary checks with non-zero exit on forbidden edges.

Inspect repository scripts before running commands. Use actual configured commands and never claim a check passed unless it was executed and its result verified. Advisory gates may be used only while implementing remediation and must not support completion claims.
```

### Documentation line 900 replacement

```md
Update `docs/architecture/` whenever package responsibilities, dependency direction, public interfaces, registry contracts, asset identity, manifests, versioning, installation, GitHub integration, publishing, data ownership, authentication, persistence, deployment, or security boundaries change.
```

### Git workflow replacements

```md
Line 600:

- Commit coherent changes when requested and authorized; push only when explicitly authorized; report actual results and remaining blockers.

Line 718:

- Deliver: commit when requested, push only when explicitly authorized, and report actual results.

Line 948:

- Push only when the user explicitly authorizes pushing; do not push in local-only workflows.

Line 954:
If push is authorized and fails, preserve the local commit, record the exact error, and report that the push did not succeed. Retry after subsequent commits as appropriate.

Line 1026:

- Push was performed only when explicitly authorized; local-only commits were recorded with hashes and push was reported as intentionally not performed.

Line 1052:

- Commit coherent changes when requested; push only with explicit authorization; report blockers and incomplete work honestly.
```

## docs/architecture/technical-standards.md

### Line 22

```md
| Test runner | Vitest for unit/component/integration; Playwright for browser interaction and visual regression |
```

### Lines 81-83

```md
- Other domains (`dashboard`, `assets`, `collections`, `compositions`, `publishers`, `settings`) exist only when their own queries/components/fixtures exist. No placeholder modules. `modules/auth` is a real domain module with client-safe exports and a `server-only` Better Auth adapter; visual-only auth pages alone do not justify a module.
- No published package and no `apps/registry-api` package may depend on any `modules/*` package. Third-party UI engines (`cmdk`, `@radix-ui/*`, `lucide-react`) are confined to `packages/ui/src/**`.
- These are ratified contracts governing the redesign, not a claim that the modules already exist. At this baseline `modules/core` and `modules/registry` exist; `modules/app`, `modules/auth`, and domain modules are introduced only with real code and tests. Phasing is recorded in `.agents/reports/T-002-PLAN.md` and the approved roadmap.
```

## docs/architecture/README.md

### Lines 31-32

```md
Intents are derived from each ADR's title and Decision section. ADR-001…015 have transcribed
records in this directory; the former `.agents/decisions/` originals were deleted at `cbaeacd`
and are recoverable only from git history.
```

### Lines 40-50 ADR table replacement

```md
| [ADR-005](./ADR-005-credential-free-webhook-boundaries.md) | Keep webhook-only configuration credential-free via a separate factory, with atomic claiming, dispatch, and tunnel boundaries. | Accepted — transcribed |
| [ADR-006](./ADR-006-publication-provenance-boundary.md) | Treat local builds as a provenance candidate; only the registry may record verified, immutable publications. | Accepted — transcribed |
| [ADR-007](./ADR-007-frontend-module-topology.md) | Define private frontend `modules/*` packages and the `core <- domains <- app <- apps/web` dependency direction. | Accepted — transcribed |
| [ADR-008](./ADR-008-tanstack-query.md) | Adopt TanStack Query as the single web data/cache layer with per-request clients and domain-owned query keys. | Accepted — transcribed |
| [ADR-009](./ADR-009-motion-for-react.md) | Allow Motion for React only for orchestrated motion; CSS motion tokens drive sidebar hover/collapse. | Accepted — transcribed |
| [ADR-010](./ADR-010-radix-context-menu.md) | Add one Radix-backed `ContextMenu` in `packages/ui` for keyboard-accessible item actions. | Accepted — transcribed |
| [ADR-011](./ADR-011-cmdk-command-palette.md) | Put cmdk behind a single design-system `CommandPalette` backed by one registry-data command registry. | Accepted — transcribed |
| [ADR-012](./ADR-012-registry-repository-and-artifact-layout.md) | Establish one canonical registry artifact layout/resolver and a `RegistryRepository` port with a server-only disk adapter. | Accepted — transcribed |
| [ADR-013](./ADR-013-app-shell-and-navigation-ownership.md) | Put shell/nav policy in `modules/app` and generic primitives in `packages/ui`; one collapsible sidebar with groups, context menus, workspaces. | Accepted — transcribed |
| [ADR-014](./ADR-014-design-system-only-controls.md) | Require every interactive control to come from `@simplify-dev/ui`; no bare native controls in pages or modules. | Accepted — transcribed |
| [ADR-015](./ADR-015-framework-baseline-and-doc-reconciliation.md) | Reconcile docs to the Next 16/React 19 baseline and transcribe ratified ADRs into `docs/architecture/`. | Accepted — transcribed |
| [ADR-016](./ADR-016-end-user-auth-boundary.md) | Define real Better Auth GitHub sign-in through `modules/auth`, reuse GitHub App OAuth credentials, and verify JWTs with jose in registry-api. | Proposed |
| [ADR-017](./ADR-017-database-and-migrations-boundary.md) | Create private `@simplify-dev/database` as the sole Postgres/Drizzle schema, connection, and migration owner, including user-scoped workspaces. | Proposed |
| [ADR-018](./ADR-018-browser-testing-and-blocking-gates.md) | Add Playwright for browser/visual regression and promote corrected boundary/control gates to blocking. | Proposed |
| [ADR-019](./ADR-019-local-only-delivery-and-manual-deploy.md) | Commit locally when requested; push/deploy only with explicit authorization; Vercel/Render remain user-operated. | Proposed |
| [ADR-020](./ADR-020-cocoa-burnt-apricot-design-system.md) | Adopt Cocoa/Burnt Apricot dark-only tokens, grouped collapsible sidebar, design-system-only controls, and restrained Motion. | Proposed |
```

### Line 84

```md
ADR-005…015 are indexed with intent summaries in the Architecture Decision Records section above; transcribed summary records are local files in this directory. ADR-016…020 are proposed until the contract amendments are accepted.
```

## ADR decision clauses

### ADR-016 — End-user auth boundary

```md
## Decision

End-user authentication is owned by a real private `modules/auth` domain module. Its root entry point exports only browser-safe contracts, hooks, and Better Auth client configuration. Its `./server` subpath is guarded by `server-only` and owns the Better Auth server instance, GitHub OAuth provider configuration, session/JWT plugin configuration, and the `@better-auth/drizzle-adapter` wiring to `@simplify-dev/database`. `apps/web` owns the Next.js route adapter and auth page composition.

Per user decision, the Better Auth GitHub provider reuses the existing GitHub App Client ID/Secret, with the App's Email Addresses permission set to Read-Only and separate development/production callback URLs. Repository installation authorization remains a distinct responsibility and must not be conflated in code, persistence, or UI copy.

`apps/registry-api` verifies bearer tokens against Better Auth's JWT plugin JWKS endpoint using `jose`, with issuer/audience configured from environment variables. Only mutating/publishing endpoints require bearer auth; `/healthz`, public reads, and `POST /webhooks/github` keep their existing behavior. GitHub webhook authentication remains HMAC-based and separate. `apps/registry-api` must not import `modules/*`, Better Auth server configuration, database clients, or secrets.

`/register` is a truthful GitHub sign-up/sign-in entry point. `/forgot-password` states that password reset is unavailable under GitHub-only auth and offers GitHub sign-in and support guidance. No fake success states are permitted.
```

### ADR-017 — Database and migrations boundary

```md
## Decision

Create one private package, `@simplify-dev/database`, as the sole owner of Postgres connection lifecycle, Drizzle schema, generated migrations, and migration execution. It depends only on database tooling and runtime drivers, exposes a narrow public entry point, and must not depend on `modules/*`, React, `next/*`, or the registry asset model. Migrations are generated and reviewed as artifacts and applied by an explicit manual command; applications must not auto-migrate at startup.

Auth tables are defined once in this package and consumed through the `modules/auth/server` adapter. Per user decision, workspaces become user-scoped and are persisted in this package with per-user authorization; the previous local-only `Workspace` contract is superseded once Phase P3 lands, while fixture-backed local workspaces remain permitted before then.
```

### ADR-018 — Browser testing and blocking gates

```md
## Decision

Vitest remains the general unit/component/integration test runner. Playwright is approved only for browser interaction, responsive behavior, and visual regression snapshots. Missing snapshots fail the run. Native-control and token rules in `eslint.config.mjs` and architecture boundary checks become blocking only after the rule coverage and existing violations are corrected. CI and local development must use the same strict gate mode. Design-system `Link`/`NavLink`, `Select`, and overlay primitives replace raw app-level controls before native-control promotion.
```

### ADR-019 — Local-only delivery and manual deploy

```md
## Decision

Repository agents commit coherent work only when requested and never push, open pull requests, or deploy without explicit authorization. Vercel and Render deployments are manual user operations; agents may prepare deployment configuration only when separately requested and reviewed. Completion evidence records local commit hashes and explicitly states when push/deploy was intentionally not performed. This decision supersedes the unconditional push-after-every-commit rules in the Git workflow.
```

### ADR-020 — Cocoa / Burnt Apricot design system

```md
## Decision

Adopt the Cocoa / Burnt Apricot visual direction as the canonical dark-only design system. Raw color values live only in `packages/tokens/src/source/tokens.json`; generated CSS/TS outputs are regenerated, never hand-edited. User-supplied roles: background `#171310`, surface `#211B17`, surface-raised `#2B231E`, surface-hover/overlay `#352A23`, foreground `#F3EAE2`, foreground-muted `#B9AA9D`, border-subtle `#49392F` (hairlines only), accent/focus `#E79A70`, foreground-on-accent `#171310`. User-approved accessibility-derived values: background-subtle `#1A1512`, foreground-subtle `#A29384`, border-strong `#8A7668`, accent-hover `#F0AC8A`, accent-pressed `#D4845E`, plus derived status colors and surfaces recorded in `.agents/reports/T-002-B.md`.

The sidebar is grouped, collapsible, and hover-reveal; group collapse uses the design-system `Collapsible`; context menus are Radix-backed inside `packages/ui`; mobile navigation uses `Drawer`. Every interactive control comes from `@simplify-dev/ui`; no native dropdown, select, or other native interactive control is permitted in `apps/web/**` or `modules/**`. CSS motion tokens drive micro-states; Motion for React is confined to `modules/app` orchestration and must honor `prefers-reduced-motion`. Dark-only is an explicit release scope; token roles remain theme-neutral and a future light theme is additive only.
```

## docs/MODEL.md theme expectation

Update the theme statements that require light/dark themes to record the explicit dark-only release scope, while keeping token roles theme-neutral and future light theme additive. Do not claim a light theme exists.

## TODO.md

Add phases F1–F7 (frontend) and P1–P4 (platform) with binary acceptance criteria matching `.agents/reports/T-002-PLAN.md`. Do not mark any new phase complete. Preserve existing phases and statuses; correct the Phase 11/12 heading/status mismatch only if the documenter can verify actual state from the plan and source. Record Phase 8 as blocked on GitHub App credentials.
