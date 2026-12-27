# T-002 — Phased implementation plan

- Status: ready for user review at phase boundaries. Decisions: `.agents/decisions/DECISION-ROADMAP-001.md`.
- Research basis: `.agents/reports/T-001-A.md` … `T-001-D.md`; architecture review `.agents/reports/T-002-A.md`; design spec `.agents/reports/T-002-B.md`.

## 1. Verified current state

- Branch `feat/web-and-platform-foundation`, HEAD `cbaeacd`, tracked tree clean; only untracked `.agents/`. 64 commits ahead of main, 0 behind.
- Frontend: only `modules/core` and `modules/registry` exist; no `modules/app`, no domain modules, no redesigned shell; `apps/web/app/` has only 5 route files. Registry data comes from the server-only on-disk adapter. `createAppQueryClient()` exists but no production provider.
- UI: token pipeline is canonical but palette differs; no Select/ContextMenu/Drawer/Sidebar/ScrollArea/Breadcrumb/Collapsible/CommandPalette/Toast/EmptyState; Button has 5 variants and 28/36/44px heights; native-control and hex gates are warn-only; two bare anchors violate ADR-014.
- Backend: registry-api is a webhook receiver with in-memory delivery store, no bearer auth, no DB; Dockerfile runner cannot resolve API workspace deps; no watch mode; no Vercel/Render manifests; boundary checks are report-only.
- Baseline: Node 20.19.5, pnpm 9.15.9; tracked files pass Prettier; boundary scan 196 files/0 warnings; `pnpm lint`, `typecheck`, `test`, `build` were NOT freshly run and must be before any completion claim.

## 2. Goals and non-goals

Goals: (a) domain-oriented modules with enforced boundaries; (b) token-driven Cocoa/Burnt Apricot design system with grouped, collapsible, smoothly animated sidebar and zero native app controls; (c) full public, auth and dashboard page surface with honest local data; (d) Postgres persistence, real Better Auth GitHub sign-in, durable webhook processing, API bearer auth; (e) deployment-ready artifacts and blocking quality gates.
Non-goals: live deployment, pushing, creating secrets, using real GitHub App credentials for verification (none available), light theme, email/password auth, fake backend success states, placeholder modules.

## 3. Contract amendments and ADRs (Phase 0)

Transcribe ADR-005..015 into `docs/architecture/**` only; fix broken links and the false "no modules directory" claim; create and accept:

- ADR-016 End-user auth boundary: real `modules/auth` (client root + `server-only ./server`), Better Auth GitHub provider REUSING GitHub App Client ID/Secret with Read-Only Email permission, separate dev/prod callbacks, truthful /register and /forgot-password, JWT plugin + jose/JWKS verification in registry-api for mutation endpoints only (issuer/audience from env), webhook HMAC unchanged.
- ADR-017 Database and migrations: private `@simplify-dev/database` owns Postgres/Drizzle schema, connection, explicit migrations; includes user-scoped workspace table (overrides local-only workspace contract); no auto-migrate.
- ADR-018 Browser testing and blocking gates: Playwright browser/visual layer alongside Vitest; promote boundary/native/hex gates only after rules and violations are fixed.
- ADR-019 Local-only delivery and manual deploy: commit locally when requested; no push/deploy without explicit authorization; user operates Vercel/Render manually.
- ADR-020 Cocoa/Burnt Apricot design system: dark-only release, derived accessible hexes approved, token roles theme-neutral, grouped collapsible sidebar, no native controls, restrained Motion usage.
  Amend `AGENTS.md`, `docs/architecture/technical-standards.md`, `docs/architecture/README.md`, `docs/MODEL.md` theme expectation, and `TODO.md` accordingly. Record the AGENTS.md "subagents must not modify TODO.md" conflict resolution: coordinator explicitly leases TODO.md to documenter for Phase 0.

## 4. Global constraints and decisions

- All interactive controls from `@simplify-dev/ui` public entry; `cmdk`, `@radix-ui/*`, `lucide-react` confined to `packages/ui/src/**`; no native `select`, `option`, `input`, `textarea`, `button`, `a`, `dialog`, `details`, `summary` in `apps/web/**` or `modules/**`.
- Sidebar: declarative groups from `NavContribution[]`, expanded 240px / collapsed 56px / hover-reveal with no layout shift, group collapse via `Collapsible`, keyboard-accessible `ContextMenu`, workspace switcher via `DropdownMenu`, mobile via `Drawer`; one `navConfig`.
- Motion: CSS transitions with `--sd-motion-*` and `prefers-reduced-motion`; Motion for React only in `modules/app` for shell/command-palette orchestration; no spring/bounce; <=200ms enter.
- Colors: only in `packages/tokens/src/source/tokens.json`; generated outputs regenerated; derived hexes approved by user; status colors include icon + text.
- Registry data stays on the server-only disk adapter; new domains use fixtures behind ports with honest states.
- Commits local only; no push, no deploy, no secrets; no live verification without credentials.

## 5. Ordered phases (frontend first, then platform)

### Phase 0 — Contract, ADR and roadmap alignment

Owner: documenter. Reviewer: reviewer. Architect re-review required after diff.
Scope: AGENTS.md, TODO.md, docs/**.
Acceptance: ADRs transcribed/created/accepted; all broken references fixed; TODO.md has new phases F1-F7 and P1-P4 with binary acceptance criteria; no claim of shipped functionality; `pnpm format:check` passes on tracked files.
Verification: `git diff --check`, `pnpm exec prettier --check` on changed files, reviewer + architect sign-off.

### Phase F1 — Architecture and boundaries

Owner: coder. Reviewer: reviewer. Depends: Phase 0.
Scope: modules/core/**, modules/registry/**, apps/web/**, scripts/checks/boundaries.mjs, package manifests, root config.
Acceptance: `APP_ROUTES` extended to full page set; production `QueryClientProvider` wired from `createAppQueryClient()` with domain hooks usable; new boundary rules for auth/database/registry-api edges added (still report-only until F7); bare anchors replaced with design-system `Link`; unused dependency resolved; no domain module created without real code.
Verification: `pnpm typecheck`, `pnpm test`, `node scripts/checks/boundaries.mjs --self-test`, targeted Vitest for provider/route contracts.

### Phase F2 — Design system foundation

Owner: coder. Sign-off: ui-ux-designer before and after. Depends: F1.
Scope: packages/tokens/**, packages/ui/**.
Acceptance: Cocoa token source + regenerated outputs; derived hexes; surface-inset/border-subtle/border-strong; control sizes 32/40/48/52; Button link/icon variants; primitives Select, Popover, ContextMenu, Drawer, Sidebar, Collapsible, Breadcrumb, ScrollArea, CommandPalette, Toast, EmptyState, Icon exported publicly; expanded contrast tests all surfaces; hardcoded motion/opacity literals tokenized; component/DOM tests incl. Tabs/DropdownMenu/Tooltip.
Verification: `pnpm --filter @simplify-dev/tokens test`, `pnpm --filter @simplify-dev/ui test`, typecheck, ui-ux-designer sign-off.

### Phase F3 — Application shell

Owner: coder. Sign-off: ui-ux-designer. Depends: F2.
Scope: modules/app/**, apps/web/app/layout.tsx, providers.
Acceptance: `AppShell`, `AppSidebar`, grouped `navConfig`, `useSidebarState`, workspace switcher (fixture-backed until P3), `CommandPaletteHost`, mobile `Drawer`, one action set, optional Motion transitions with reduced-motion guard; no route knowledge in `packages/ui`.
Verification: Vitest shell state/nav tests, typecheck, keyboard tests, ui-ux-designer sign-off.

### Phase F4 — Landing page

Owner: coder. Sign-off: ui-ux-designer. Depends: F3.
Scope: apps/web/app/page.tsx, apps/web/components/**, new public route scaffolding.
Acceptance: editorial hero, product demonstration, building-blocks concept, asset ecosystem, CLI installation, GitHub source-of-truth, publishing model, final CTA, footer; real links to Explore/Docs/app; no card-per-section; links functional.
Verification: component tests, link assertions, Playwright snapshot (if available in F7 otherwise recorded limitation).

### Phase F5 — Registry experience

Owner: coder. Depends: F4.
Scope: apps/web/app/explore/**, assets/[slug]**, collections/[slug]**, compositions/[slug]**, docs/**, modules/registry/** as needed.
Acceptance: local search, category filters, sorting, detail pages, version/dependency/install presentation, loading/empty/error states, breadcrumbs, docs shell; data via repository port/server adapter, not hardcoded page arrays.
Verification: Vitest mapper/filter/hook tests, typecheck, Playwright page states.

### Phase F6 — Auth pages and dashboard surface

Owner: coder. Depends: F5.
Scope: apps/web/app/(auth)/**, apps/web/app/dashboard/**, new domain modules only with real code/tests/fixtures, modules/core navigation.
Acceptance: `/login`, `/register`, `/forgot-password` with truthful GitHub-only behavior; `/dashboard`, library, collections, compositions, publishers, analytics, settings, activity, projects, credentials all navigable with fixture-backed repositories and honest empty/loading/error states; no fake success claims; one shell/nav config.
Verification: Vitest route/contract/state tests, typecheck, Playwright at 3 viewports.

### Phase F7 — Frontend integration and quality

Owner: foundation (gates/CI) + coder (fixes). Depends: F6.
Scope: eslint.config.mjs, scripts/checks/**, .github/workflows/ci.yml, Playwright config/tests.
Acceptance: boundary rules complete and non-zero on violations; native-control/hex rules error; source-scan Vitest test; Playwright screenshots + axe at 390x844, 834x1112, 1440x900 for all pages/states; zero serious/critical axe violations; no horizontal overflow; reduced-motion run passes; full gates pass.
Verification: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `node scripts/checks/boundaries.mjs`, `pnpm exec playwright test`.

### Phase P1 — PostgreSQL foundation

Owner: foundation (Docker/CI) + coder (package). Depends: F7.
Scope: packages/database/**, docker-compose.yml, .env.example, docs/development/**.
Acceptance: private server-only package with schema (auth, github installations, webhook deliveries, registry metadata, user-scoped workspaces), connection factory, generated + reviewed migrations, explicit migration command; Docker Postgres service with named volume and healthcheck; docs use `--env-file .env.local`; no secrets committed; no auto-migrate.
Verification: package build/test, migration generation review, `docker compose --env-file .env.local config` (if Docker available), typecheck.

### Phase P2 — Better Auth integration

Owner: coder. Sign-off: security + reviewer. Depends: P1.
Scope: modules/auth/**, apps/web/app/api/auth/[...all]/route.ts, auth pages wiring, packages/database/schema.
Acceptance: GitHub provider reusing GitHub App Client ID/Secret with Read-Only Email permission; sessions and server-side validation; protected dashboard routes; sign-out/failure states; client root has no secrets/DB; `./server` guarded by `server-only`; tests with controlled fakes, no live credentials; truthful register/forgot-password behavior.
Verification: Vitest auth tests, boundary check, typecheck, security sign-off; live OAuth recorded as blocked (no credentials).

### Phase P3 — GitHub installation and user-scoped workspaces

Owner: coder. Sign-off: security. Depends: P2.
Scope: modules/auth/**, packages/github/**, packages/database/**, dashboard settings/projects pages.
Acceptance: installation flow contracts and setup/callback distinction, persisted installation/repository associations with ownership checks, user-scoped workspace persistence with authorization, UI flow with honest blocked state when credentials absent; GitHub concepts stay in integration boundaries.
Verification: Vitest contract/authz tests, security sign-off, typecheck.

### Phase P4 — Durable registry API and deployment artifacts

Owner: coder + foundation. Sign-off: security + reviewer. Depends: P3.
Scope: apps/registry-api/**, packages/github/**, Dockerfile, docker-compose.yml, render.yaml, vercel.json, docs/development/**.
Acceptance: Postgres-backed webhook delivery store with atomic claim, retry/backoff and out-of-order safety; payload/size/timeouts retained; jose JWKS bearer verification on mutations only; public reads/health/HMAC webhooks unchanged; API production image actually runs with workspace deps; dev watch mode; Vercel/Render config, build filters, env template, manual deployment guide; no live deploy.
Verification: API Vitest suite incl. retry/idempotency/JWKS failures, Docker build of API target (if Docker available), full gates, security + reviewer sign-off.

## 6. Parallelism

- Phase 0 is sequential and blocks everything.
- Within F2, token source work and UI primitives are tightly coupled to generated outputs → sequential.
- F3/F4/F5/F6 are sequential (shell before pages).
- P1 package work and Docker/CI edits have disjoint leases and can run in parallel; P2/P3/P4 are sequential after P1.
- Mutating tasks never overlap leases; read-only reviews run in parallel with other reviews only.

## 7. Pre-existing errors and remediation

Tracked as bounded work in the owning phase: broken ADR links and false docs (Phase 0); TODO heading/status mismatch (Phase 0); bare anchors and input border contrast and hardcoded motion (F1/F2); missing component tests (F2); report-only gates (F7); Docker API runtime deps and webhook retry/out-of-order defects and no watch mode (P4); unbounded in-memory store (P1/P4); `pnpm format:check` failure on untracked `.agents` files (coordinator governance files must be formatted by coordinator before gates).

## 8. Risks and verification limitations

- No GitHub App credentials/cloudflared: live OAuth, installation, webhook and JWKS verification cannot be executed; code/tests only; explicitly blocked, not claimed complete.
- No browser available to coordinator, but Playwright approved: browser binaries may require download; if unavailable, record exact failure and do not claim visual sign-off.
- User deploys manually; deployment configs are prepared only, never executed.
- "Reuse GitHub App" requires Email permission Read-Only and separate callbacks; misconfiguration risk documented in ADR-016.
- User-scoped workspaces change a public contract; requires ADR-017 and architect re-review after Phase 0.
- No push: all commits local, hashes reported.

## 9. Definition of done and commits

Each phase: acceptance criteria verified, applicable gates executed with exact outcomes, independent reviewer sign-off, specialist sign-offs (ui-ux-designer, security, architect as applicable), actual diff inspected within lease, coherent local commit with hash recorded in ledger. No phase is marked done while a required check is blocked or unverified. Final report lists commits, branch, working tree, and all residual limitations.
