# Decision record — roadmap scope and platform decisions

Source: user answers to coordinator questions, plus follow-up message. Status: accepted by user; recorded by coordinator.

1. Roadmap scope: both frontend architecture/experience redesign and backend/platform foundation, in one sequenced roadmap; frontend first.
2. Pacing: phase by phase; implement, verify, commit, and report each phase before starting the next.
3. Auth module conflict: amend AGENTS.md/technical-standards to permit a real `modules/auth`; user explicitly chose "Amend contract, create modules/auth".
4. Auth depth: real Better Auth GitHub sign-in now (sessions, server-side validation, protected dashboard routes).
5. Database: approve PostgreSQL + Drizzle ORM + committed migrations + private `packages/database`.
6. Deployment: user will deploy manually by connecting the GitHub main repo to Vercel/Render; user states web and registry-api are already deployed. Coordinator must not deploy; provide recommendation/best approach in the plan. No push.
7. Dependencies approved: motion, cmdk + Radix ContextMenu, lucide-react, Better Auth + Drizzle + postgres, plus Playwright for visual QA. Implement all pages suggested by the AI: public landing/explore/detail/docs, dashboard and its subroutes, auth pages, etc.
8. Visual direction: supersedes the earlier Dark Monochrome palette. Adopt "Cocoa / Burnt Apricot" with supplied hexes, dark mode only, layered cocoa surfaces, typography-led design, restrained borders, purposeful motion, functional status colors.
9. UI requirements from follow-up: sidebar must have declarative groups; absolutely no native HTML dropdown/select/other native interactive controls in app code; smooth Notion-like animations.
10. Visual QA: add Playwright (three breakpoints, screenshots, axe checks).
11. ADR records: transcribe deleted ADR summaries into `docs/architecture/**` only; do not restore `.agents/decisions/**`.
12. Boundary gates: make architecture/native-control/hex gates blocking after gaps and violations are fixed.
13. Domain modules: create only when their own code/fixtures/tests exist.
14. Registry data: keep the existing server-only on-disk adapter; fixtures for new domains.
15. Git: local commits only; no push.
16. Credentials: no GitHub App credentials and no cloudflared available; live webhook/OAuth verification is blocked and must be reported as a limitation.
17. Updates to prior decisions: visual-only auth and manual visual QA clauses are superseded; docs/MODEL.md light/dark theme expectation is superseded by explicit dark-only release scope (token roles remain theme-neutral).

Open items escalated after specialist review are tracked in `.agents/ledger.yaml` T-002 and the question tool; no assumption was made on them.
