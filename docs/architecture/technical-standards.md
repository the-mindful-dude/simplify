# Technical Standards

Status: Approved. Source of truth: `docs/MODEL.md`.

## 1. Purpose

This document defines the language, tooling, module boundaries, quality gates, and
versioning standards for the simplify.dev monorepo.

## 2. Language and Runtime Baseline

| Area                   | Standard                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| Primary language       | TypeScript                                                                                      |
| Runtime                | Node.js >=20.9.0 (20 LTS)                                                                       |
| TypeScript             | 5.x, strict mode                                                                                |
| React                  | 19.x                                                                                            |
| Next.js                | 16.4.6                                                                                          |
| Package manager        | pnpm 9.x workspaces                                                                             |
| Module format          | ESM only                                                                                        |
| Build orchestration    | Turborepo                                                                                       |
| Test runner            | Vitest for unit/component/integration; Playwright for browser interaction and visual regression |
| Linting                | ESLint                                                                                          |
| Formatting             | Prettier                                                                                        |
| Headless UI foundation | Radix UI                                                                                        |
| Styling                | CSS custom properties + CSS Modules                                                             |

Exact patch versions are pinned in the root `package.json`, `pnpm-lock.yaml`, and
`.nvmrc`. Upgrades are deliberate changes that update this document when they alter
support guarantees.

## 3. Repository and Workspace Rules

- The repository is a pnpm workspace orchestrated by Turborepo.
- Every workspace package has its own `package.json`, `tsconfig.json`, `src/index.ts`,
  and `README.md`.
- TypeScript uses a shared base configuration and project references where appropriate.
- Packages are ESM-only and expose explicit `exports`.
- `internal/` directories and non-entry files are not exported.
- Shared tooling configuration lives at the repository root.
- Generated output, coverage, local registry data, `.simplify/`, and environment files are
  ignored.

## 4. Module Boundaries

Dependencies must flow toward stable contracts. Cycles are forbidden.

```
apps/web ───────────────► registry client, ui, tokens, preview runtime
apps/registry-api ──────► registry, github
cli ────────────────────► registry client/resolver, tooling
github ─────────────────► registry contracts only
tooling ────────────────► schemas, registry contracts
blocks ─────────────────► ui, interaction, integration contracts
ui ─────────────────────► tokens
interaction ────────────► framework-independent code only
tokens ─────────────────► framework-independent code only
registry ───────────────► schemas only
schemas ────────────────► no runtime dependencies
```

Hard rules:

- The registry and asset model must not depend on GitHub-specific concepts.
- The GitHub integration must not own or redefine the registry asset model.
- The CLI must not import web application internals.
- The web application must consume registry data, not maintain a separate catalogue.
- Framework-independent logic must not import React or UI components.
- Core logic must not import provider SDKs or database clients directly.
- Integrations implement contracts and remain optional dependencies.
- Packages must import only public entry points of other packages.
- A new package requires a genuine reusable boundary, not merely a folder.

### 4.1 Frontend module topology (ADR-007, ADR-013)

- `modules/*` are **private** `@simplify-dev/*` workspace packages owned by the application. They are never published contracts, and `pnpm-workspace.yaml` includes the `modules/*` pattern.
- Dependency direction is strictly `core <- domains <- app <- apps/web`. `modules/app` receives domain contributions as data assembled by the `apps/web` composition root; it does not depend on domain modules.
- `modules/core` holds framework-independent contracts and pure infrastructure only: no React, no `next/*`, no filesystem or network I/O, no domain entity types. Only `modules/app` and `apps/web` may import `next/*`.
- `modules/app` owns the shell, `navConfig`, sidebar composition, providers, command/mobile hosts and sidebar action definitions. Domain modules contribute `NavContribution[]` data and never import `modules/app`.
- `modules/registry` is the frontend feature module: a `RegistryRepository` port with hooks and view mappers. Production data comes from the remote registry API. Any on-disk adapter is fixture/local-tooling only; it is never a production discovery path. Path, version and validation rules are owned by canonical registry contracts. `apps/registry-api` owns transport/webhook/public API behavior and must not be conflated with the frontend domain module.
- Other domains (`dashboard`, `assets`, `collections`, `compositions`, `publishers`, `settings`) exist only when their own queries/components/fixtures exist. No placeholder modules. `modules/auth` is a real domain module with client-safe exports and a `server-only` Better Auth adapter; visual-only auth pages alone do not justify a module.
- No published package and no `apps/registry-api` package may depend on any `modules/*` package. Third-party UI engines (`cmdk`, `@radix-ui/*`, `lucide-react`) are confined to `packages/ui/src/**`.
- These are ratified contracts governing the redesign, not a claim that the modules already exist. At this baseline `modules/core` and `modules/registry` exist; `modules/app`, `modules/auth`, and domain modules are introduced only with real code and tests. Phasing is recorded in `.agents/reports/T-002-PLAN.md` and the approved roadmap.

### 4.2 Design-system-only interactive controls (ADR-014)

- Every interactive control rendered by `apps/web/**` or `modules/**` must come from `@simplify-dev/ui`'s public entry point. Bare native controls (`<select>`, `<option>`, `<input>`, `<textarea>`, `<button>`, `<a>`, `<dialog>`, `<details>`, `<summary>`) and hand-rolled menus/dropdowns are not permitted in pages or modules.
- A design-system component may emit the underlying semantic element internally (for example `Button asChild` for anchors). Accessibility is provided by the component, not by ad hoc page markup.
- Plain semantic elements in app code are limited to non-interactive content (`div`, `span`, headings, lists, `img`). Forms use `InputField`/`Select`; overlays use `Dialog`/`Drawer`; navigation uses design-system `Link`/`NavLink`, `Button asChild`, or `Breadcrumb`.
- Visual values come from `var(--sd-*)` tokens. No literal brand colors or hardcoded motion values outside the token source and its generated output.

### 4.3 Application shell and sidebar (ADR-013)

- `modules/app` owns the shell and navigation policy (`AppShell`, `AppSidebar`, `navConfig`, the workspace-switcher data contract, sidebar actions, `useSidebarState`, `CommandPaletteHost`). `packages/ui` owns only route-agnostic presentational primitives (`Sidebar`, `Collapsible`, `ContextMenu`, `Breadcrumb`, `ScrollArea`, `Drawer`, `Tooltip`).
- The redesigned sidebar must be collapsible and expose declarative groups, keyboard-accessible item context menus and a local workspace switcher backed by fixtures/persisted preference through injected storage — no server or account linkage.
- Collapse/hover reveal animation uses CSS transitions driven by `--sd-motion-*` tokens and `prefers-reduced-motion`. Motion for React is limited to orchestrated shell/command-palette transitions in `modules/app` behind a shared reduced-motion guard (ADR-009); it is not the sidebar hover mechanism.
- One `navConfig` and one set of sidebar actions; no per-page sidebar, menu or duplicate nav state. Mobile navigation uses the ui `Drawer` primitive. These are requirements for the redesign, not shipped UI; the existing header and registry browser remain until migration.

### 4.4 Auth, persistence, and API boundaries (ADR-016–019)

- `modules/auth` is the only module allowed to own end-user authentication contracts. Its root entry point is browser-safe; its `./server` subpath is guarded by `server-only` and owns Better Auth server configuration, the GitHub OAuth provider, JWT plugin configuration, and the `@better-auth/drizzle-adapter` wiring to `@simplify-dev/database`.
- `@simplify-dev/database` owns Postgres schema, connection lifecycle, and explicit migrations. It must not depend on any `modules/*` package, React, `next/*`, or the registry asset model. Applications must not auto-migrate at startup.
- `apps/registry-api` verifies bearer tokens locally against Better Auth's JWKS using `jose`, configured from environment variables. It must not import `modules/*`, Better Auth server configuration, database clients, or secrets. GitHub webhook authentication remains HMAC-based and separate.
- GitHub App repository authorization and Better Auth GitHub OAuth are distinct responsibilities even when the same App Client ID/Secret are reused. The App needs Email Addresses permission Read-Only and separate development/production callbacks for sign-in; credentials must not reach browser code.
- Workspaces are user-scoped and persisted through `@simplify-dev/database` with per-user authorization once Phase P3 lands. Fixture-backed local workspaces are permitted only before then.
- Repository agents commit coherent work only when requested; push, pull requests, and deployment require separate explicit authorization. Vercel/Render configurations are prepared but never deployed by agents.

## 5. TypeScript and API Conventions

- `strict` is enabled. Avoid `any`; isolate and justify it when unavoidable.
- Public APIs use explicit types and deliberate exports.
- No wildcard re-exports of internal modules.
- Prefer named exports for utilities and logic. Default exports are limited to framework
  entry points that require them.
- Use discriminated unions for state machines and result types.
- Use `readonly` for immutable inputs where practical.
- Avoid non-null assertions in public code; validate at boundaries.
- Public contracts must be documented with TSDoc when the name and types are not
  self-explanatory.

## 6. Error Handling

- Use structured error types with stable codes for CLI, registry, GitHub, and installer
  failures.
- Error messages must be actionable and must identify the file, field, or operation.
- Never include secrets, tokens, environment values, or private paths in errors or logs.
- Distinguish expected validation failures from unexpected internal errors.
- Network, webhook, and installation operations must be retryable and idempotent where
  the contract allows it.
- Partial failures must leave the project or registry in a consistent state or report the
  exact recovery step.

## 7. Testing Strategy

| Area         | Required coverage                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Schemas      | Valid and invalid fixtures; compatibility tests.                                                                        |
| Registry     | Lookup, indexing, immutability, artifact integrity.                                                                     |
| Resolver     | Nested, missing, conflicting, circular, and optional dependencies.                                                      |
| CLI          | Commands without a real TTY; dry-run, conflicts, rollback, path safety.                                                 |
| GitHub       | Signature verification, idempotency, retries, lifecycle events.                                                         |
| Tooling      | Validation, build determinism, include/exclude rules.                                                                   |
| Logic        | Unit tests without a React runtime.                                                                                     |
| UI           | Accessibility, keyboard, focus, themes, responsive behavior, visual regression.                                         |
| Blocks       | Loading, empty, error, pending, success, disabled, streaming, cancellation.                                             |
| Integrations | Contract tests with controlled services.                                                                                |
| UI/browser   | Vitest accessibility, DOM, and component-state tests; Playwright interaction, responsive checks, and visual regression. |
| Auth         | Provider configuration, session, sign-out, and failure states with controlled fakes; no live credentials.               |
| Persistence  | Schema/migration review and repository tests against a controlled database when available.                              |
| Installation | Package, source, hybrid, updates, removal, fresh and existing projects.                                                 |

Tests must not depend on real credentials or private services. Use controlled fakes and
fixtures. Missing visual snapshots fail the browser run; they are not silently accepted.

## 8. Quality Gates

The repository CI and local development must run the same gates:

1. Format check.
2. Lint, with native-control and token rules at `error` severity after remediation.
3. Type-check.
4. Vitest unit/component/integration tests.
5. Playwright browser interaction and visual regression tests where UI behavior or visual output changed.
6. Build.
7. Boundary and export checks with non-zero exit on forbidden edges.

A change is not complete until all gates pass. Advisory/report-only gates may be used while
correcting rule coverage and existing violations, but they cannot support a completion claim.
Visual regression and accessibility checks apply to UI and blocks as they are introduced.

## 9. Performance Requirements

- Packages must be tree-shakeable with deliberate public exports.
- Importing one component must not pull in unrelated components or heavy dependencies.
- Heavy dependencies remain optional or isolated behind integration packages.
- Preserve React server/client boundaries deliberately; do not mark whole libraries as
  client-only.
- Avoid unnecessary rerenders, state duplication, context updates, and render-time work.
- Use dynamic imports for large or optional features where appropriate.
- Measure package size and verify tree-shaking before publishing.

## 10. Accessibility Requirements

Accessibility is functionality, not an optional style.

- Use semantic HTML and accessible names and descriptions. In `apps/web`/`modules/**`, semantic controls are emitted by `@simplify-dev/ui` components rather than ad hoc markup (ADR-014).
- Support keyboard navigation, focus management, and focus restoration.
- Provide screen-reader announcements for dynamic state.
- Implement correct dialog, menu, and overlay behavior.
- Respect reduced-motion preferences.
- Provide accessible form labels and validation messages.
- Test every named platform theme and each supported appearance mode across responsive viewports. Verify semantic status colors, foreground/surface contrast, focus indicators, reduced-motion behavior and deterministic theme selection.

## 11. Security Requirements

- Validate all external input at boundaries: registry responses, manifests, configuration,
  webhook payloads, and CLI arguments.
- Verify file integrity using stored hashes.
- Prevent path traversal and writes outside approved project directories.
- Never execute arbitrary registry-provided or repository-provided scripts.
- Never overwrite user-modified files or environment secrets without explicit consent.
- Use least-privilege GitHub App permissions and scoped publishing credentials.
- Never expose credentials to browser clients or logs.
- Treat external libraries as third-party code.
- Support deprecation and removal of unsafe versions.

## 12. Styling and Design Tokens

- Components consume semantic tokens via CSS custom properties.
- CSS Modules provide scoped component styles.
- Components must not hardcode brand values.
- Semantic roles remain distinct; changing a primary brand color must not alter
  destructive or error colors.
- Token generation is framework-independent and must not depend on React.
- Theme selection uses root attributes or classes; a global React provider is not required
  for basic components.
- Cocoa / Burnt Apricot is the default palette. Multiple named palettes are supported, and theme identity is separate from appearance mode (ADR-020 amended by ADR-026). All components consume semantic tokens rather than palette-specific values.
- Generated token outputs must be reproducible from the canonical token source.

## 13. Registry Distribution

- GitHub is the MVP source of truth for source code, manifests and repository history.
- The public registry API exposes validated, versioned metadata and immutable artifacts derived from explicit GitHub manifest declarations at exact commit SHAs.
- Production registry discovery must not scan local/server filesystems or recursively scan repositories for arbitrary manifests.
- Separate mutable discovery projections, immutable manifests and file artifacts so they can be cached independently.
- Pinned versions must not depend on the latest discovery index remaining available.
- Published artifacts retain source provenance and remain available if the source repository becomes inaccessible, subject to legal/security policy.
- Keep GitHub source access behind an adapter and keep registry storage/source details behind explicit client and resolver interfaces.

## 14. GitHub Integration Standards

- Use a GitHub App with explicitly requested, least-privilege repository permissions.
- Link authorized repositories to Simplify organizations; enforce Simplify membership/roles separately from GitHub permissions.
- Require explicit root/library manifest declarations and read only declared asset manifests and files.
- Store App credentials and private keys securely outside the repository.
- Generate short-lived installation tokens and handle expiration.
- Verify webhook signatures and validate repository/installation identity.
- Make synchronization handlers idempotent and resilient to retries and out-of-order delivery.
- Synchronize declared development assets after configured pushes; stable publication remains separately authorized and immutable.
- Never expose installation tokens or credentials to the browser.
- Treat forked pull request workflows as untrusted and credential-free.
- Record source commit, manifest path, publisher identity and artifact integrity.

## 15. Versioning

- Internal simplify.dev packages and external library releases are versioned
  independently.
- Published library versions follow Semantic Versioning.
- Published versions are immutable; corrections require a new version.
- Git tags and GitHub releases are the preferred stable release markers.
- Development snapshots use configured source-ref and commit identifiers and are distinguishable from stable releases. Do not hardcode a repository branch name as a product requirement.
- Breaking changes to manifests, configuration, or public APIs require explicit schema or
  major-version changes and compatibility notes.

## 16. Acceptance Criteria

- Language, runtime, framework, and tooling versions are fixed.
- Module boundaries and dependency direction are explicit.
- TypeScript, error handling, testing, and quality gates are defined.
- Performance, accessibility, and security minimums are defined.
- Styling, token, registry, and GitHub standards are defined.
- Internal and external versioning are explicitly independent.
