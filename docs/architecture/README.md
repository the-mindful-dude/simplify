# simplify.dev Architecture

This directory records the architecture decisions and implementation contracts for
simplify.dev. It complements, but does not replace, [`../MODEL.md`](../MODEL.md), which
defines the product model and non-negotiable boundaries.

## Reading Order

1. [`../../README.md`](../../README.md) — product summary.
2. [`../MODEL.md`](../MODEL.md) — authoritative product and architecture model.
3. [`product-scope.md`](./product-scope.md) — categories, asset model, installation modes,
   initial ecosystem, and ownership boundaries.
4. [`github-workflow.md`](./github-workflow.md) — GitHub-first library lifecycle and
   publishing model.
5. [`naming-and-identifiers.md`](./naming-and-identifiers.md) — package, CLI, asset,
   registry, and repository identifiers.
6. [`technical-standards.md`](./technical-standards.md) — languages, tooling, module
   boundaries, quality gates, and versioning.
7. [`../specifications/`](../specifications/) — public manifest, installation, versioning,
   configuration, and registry index contracts.
8. [`github-integration.md`](./github-integration.md) — GitHub App, repository
   connections, webhooks, and publishing pipeline responsibilities.
9. [`ADR-001-next16-react19-upgrade.md`](./ADR-001-next16-react19-upgrade.md) — approved Next.js 16.4.6 / React 19 upgrade and Node floor change.
10. [`ADR-002-dual-lockfiles.md`](./ADR-002-dual-lockfiles.md) — pnpm-primary with both lockfiles tracked.
11. [`ADR-003-canonical-tokens-and-ui-contracts.md`](./ADR-003-canonical-tokens-and-ui-contracts.md) — canonical tokens and `packages/ui` component contracts.
12. [`ADR-004-phase9-scope-and-tooling.md`](./ADR-004-phase9-scope-and-tooling.md) — Phase 9 scope, tooling baseline, Radix/DOM testing, and responsive API.
13. [Architecture Decision Records](#architecture-decision-records-adr) below — complete ADR-001…031
    index with status and intent.

## Architecture Decision Records (ADR)

Intents are derived from each ADR's title and Decision section. ADR-001…015 have transcribed
records in this directory; the former `.agents/decisions/` originals were deleted at `cbaeacd`
and are recoverable only from git history. ADR-016…020 were accepted by user decision on
2026-11-28 and became fully accepted contracts after architect approval of the landed diff.

| ADR                                                                                     | Intent                                                                                                                                           | Status                 |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| [ADR-001](./ADR-001-next16-react19-upgrade.md)                                          | Upgrade `apps/web` to Next.js 16.4.6 and React 19, raise the Node floor, and record the toolchain migration.                                     | Accepted — implemented |
| [ADR-002](./ADR-002-dual-lockfiles.md)                                                  | Track both lockfiles with pnpm as the primary, canonical workspace manager.                                                                      | Accepted — implemented |
| [ADR-003](./ADR-003-canonical-tokens-and-ui-contracts.md)                               | Make canonical tokens the design source and `packages/ui` the single home for reusable components.                                               | Accepted — implemented |
| [ADR-004](./ADR-004-phase9-scope-and-tooling.md)                                        | Fix Phase 9 scope, the Node/pnpm environment baseline, Radix/DOM test tooling, and responsive API conventions.                                   | Accepted — implemented |
| [ADR-005](./ADR-005-credential-free-webhook-boundaries.md)                              | Keep webhook-only configuration credential-free via a separate factory, with atomic claiming, dispatch, and tunnel boundaries.                   | Accepted               |
| [ADR-006](./ADR-006-publication-provenance-boundary.md)                                 | Treat local builds as a provenance candidate; only the registry may record verified, immutable publications.                                     | Accepted               |
| [ADR-007](./ADR-007-frontend-module-topology.md)                                        | Define private frontend `modules/*` packages and the `core <- domains <- app <- apps/web` dependency direction.                                  | Accepted (ratified)    |
| [ADR-008](./ADR-008-tanstack-query.md)                                                  | Adopt TanStack Query as the single web data/cache layer with per-request clients and domain-owned query keys.                                    | Accepted (ratified)    |
| [ADR-009](./ADR-009-motion-for-react.md)                                                | Allow Motion for React only for orchestrated motion; CSS motion tokens drive sidebar hover/collapse.                                             | Accepted (ratified)    |
| [ADR-010](./ADR-010-radix-context-menu.md)                                              | Add one Radix-backed `ContextMenu` in `packages/ui` for keyboard-accessible item actions.                                                        | Accepted (ratified)    |
| [ADR-011](./ADR-011-cmdk-command-palette.md)                                            | Put cmdk behind a single design-system `CommandPalette` backed by one registry-data command registry.                                            | Accepted (ratified)    |
| [ADR-012](./ADR-012-registry-repository-and-artifact-layout.md)                         | Establish registry path/validation contracts; its disk adapter is now fixture/local-tooling only under ADR-021.                                  | Accepted — amended     |
| [ADR-013](./ADR-013-app-shell-and-navigation-ownership.md)                              | Put authenticated shell/nav policy in `modules/app` and generic primitives in `packages/ui`; its workspace fixture is not tenancy under ADR-023. | Accepted — amended     |
| [ADR-014](./ADR-014-design-system-only-controls.md)                                     | Require every interactive control to come from `@simplify-dev/ui`; no bare native controls in pages or modules.                                  | Accepted (ratified)    |
| [ADR-015](./ADR-015-framework-baseline-and-doc-reconciliation.md)                       | Reconcile docs to the Next 16/React 19 baseline and transcribe ratified ADRs into `docs/architecture/`.                                          | Accepted (ratified)    |
| [ADR-016](./ADR-016-end-user-auth-boundary.md)                                          | Put end-user auth in a client-safe `modules/auth` with a guarded server adapter; keep OAuth credentials out of the browser.                      | Accepted               |
| [ADR-017](./ADR-017-database-and-migrations-boundary.md)                                | Put Postgres/Drizzle schema, connection lifecycle, and explicit migrations in private `@simplify-dev/database`.                                  | Accepted               |
| [ADR-018](./ADR-018-browser-testing-and-blocking-gates.md)                              | Add Playwright for browser/visual verification; make lint rules and boundary checks blocking after violations are fixed.                         | Accepted               |
| [ADR-019](./ADR-019-local-only-delivery-and-manual-deploy.md)                           | Sequence work in phases, commit locally only, and leave push/PR/deploy to explicit human action.                                                 | Accepted               |
| [ADR-020](./ADR-020-cocoa-burnt-apricot-design-system.md)                               | Retain Cocoa / Burnt Apricot as the default semantic platform palette.                                                                           | Accepted — amended     |
| [ADR-021](./ADR-021-github-backed-mvp-source-of-truth.md)                               | Use GitHub as MVP source of truth and prohibit production filesystem asset discovery.                                                            | Accepted               |
| [ADR-022](./ADR-022-extensible-assets-and-composable-recipes.md)                        | Define extensible common asset contracts and independently usable, documented recipe compositions.                                               | Accepted               |
| [ADR-023](./ADR-023-organization-first-ownership-and-authorization.md)                  | Make organizations the ownership, membership and authorization boundary.                                                                         | Accepted               |
| [ADR-024](./ADR-024-mandatory-isolated-asset-previews.md)                               | Require type-appropriate previews and isolated execution for untrusted assets.                                                                   | Accepted               |
| [ADR-025](./ADR-025-public-discovery-and-authenticated-studio.md)                       | Separate anonymous public discovery from the authenticated organization Studio.                                                                  | Accepted               |
| [ADR-026](./ADR-026-multiple-platform-themes.md)                                        | Support multiple named palettes with Cocoa as the default and mode independent from theme.                                                       | Accepted               |
| [ADR-027](./ADR-027-organization-github-account-and-publication-scoped-repositories.md) | Organization GitHub account connection and publication-scoped repositories                                                                       | Accepted               |
| [ADR-028](./ADR-028-bounded-publication-ingestion.md)                                   | Bound and validate source ingestion at an immutable commit                                                                                       | Accepted — implemented |
| [ADR-029](./ADR-029-immutable-publication-storage.md)                                   | Persist immutable organization-owned versions and verified source artifacts in PostgreSQL                                                        | Accepted — implemented |
| [ADR-030](./ADR-030-authenticated-publication-api.md)                                   | Authorize and orchestrate explicit single-asset publication through the registry API                                                             | Accepted — implemented |
| [ADR-031](./ADR-031-asset-visibility-policy.md)                                         | Define private-by-default organization-owned asset visibility, audited transitions and anonymous immutable version distribution                  | Accepted — implemented |

ADR-007…015 were ratified as Accepted on 2026-11-24 (user: "proceed"); the original ratification
record was deleted at `cbaeacd` and is recoverable only from git history. Their binding rules are summarized in
[`technical-standards.md`](./technical-standards.md) §§4.1–4.4. ADR-016…020 were accepted by user
decision on 2026-11-28 and approved by the architect after review of the landed diff. These records describe
ratified contracts for the redesign, not shipped UI, auth, database, or deployment; phasing is recorded in
`.agents/reports/T-002-PLAN.md` and the approved roadmap.

## Documentation Rules

- Architecture documents describe decisions that affect more than one package or contract
  area.
- Documents must not contradict `docs/MODEL.md`. If they do, `docs/MODEL.md` wins and the
  conflict must be resolved explicitly.
- Implementation details that are local to a single package belong in that package's
  `README.md`, not here.
- Architecture documents are living documents. Update them in the same change that alters
  the contract they describe.
- Use clear normative language: **must**, **should**, and **may** have their usual meaning.

## Status

| Document                                       | Status                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| `product-scope.md`                             | Current product scope                                              |
| `github-workflow.md`                           | Current MVP GitHub source workflow                                 |
| `naming-and-identifiers.md`                    | Initial                                                            |
| `technical-standards.md`                       | Current MVP contracts                                              |
| `ADR-001-next16-react19-upgrade.md`            | Accepted                                                           |
| `ADR-002-dual-lockfiles.md`                    | Accepted                                                           |
| `ADR-003-canonical-tokens-and-ui-contracts.md` | Accepted                                                           |
| `ADR-004-phase9-scope-and-tooling.md`          | Accepted                                                           |
| `ADR-005…015-*.md`                             | Accepted — transcribed from deleted `.agents/decisions/` originals |
| `ADR-016…020-*.md`                             | Accepted — prior architecture contracts                            |
| `ADR-021…031-*.md`                             | Accepted — current MVP product and architecture decisions          |

ADR-001…031 are indexed with intent summaries in [Architecture Decision Records](#architecture-decision-records-adr) above. Records live in this directory; the former `.agents/decisions/` originals for ADR-005…015 were deleted at `cbaeacd` and are recoverable only from git history.

ADR-021…026 record product decisions accepted on 2026-12-21. ADR-027 and ADR-028 record the GitHub connection and bounded publication-ingestion contracts. ADR-017 remains the database boundary but its user-scoped workspace ownership was superseded by ADR-023. ADR-020 retains Cocoa as the default palette; its dark-only scope was superseded by ADR-026. ADR-012's local artifact resolver is restricted to fixtures/local tooling by ADR-021. The documents are considered stable once workspace tooling enforces their rules in CI.
