# ADR-016 — End-user auth boundary

- **Task/ADR:** T-003 / ADR-016
- **Status:** Accepted — user decision (2026-11-28); architect approved the landed diff.
- **Owners:** user decision; coordinator documentation
- **Source:** newly accepted contract from `.agents/reports/T-002-A-amendments.md`.

## Context

The redesign needs real GitHub-based end-user sign-in without exposing credentials or database access to browser code, while keeping GitHub App repository authorization separate from Better Auth GitHub OAuth. `apps/registry-api` needs local bearer-token verification without importing web auth internals.

## Decision

End-user authentication is owned by a real private `modules/auth` domain module. Its root entry point exports only browser-safe contracts, hooks, and Better Auth client configuration. Its `./server` subpath is guarded by `server-only` and owns the Better Auth server instance, GitHub OAuth provider configuration, session/JWT plugin configuration, and the `@better-auth/drizzle-adapter` wiring to `@simplify-dev/database`. `apps/web` owns the Next.js route adapter and auth page composition.

Per user decision, the Better Auth GitHub provider reuses the existing GitHub App Client ID/Secret, with the App's Email Addresses permission set to Read-Only and separate development/production callback URLs. Repository installation authorization remains a distinct responsibility and must not be conflated in code, persistence, or UI copy.

`apps/registry-api` verifies bearer tokens against Better Auth's JWT plugin JWKS endpoint using `jose`, with issuer/audience configured from environment variables. Only mutating/publishing endpoints require bearer auth; `/healthz`, public reads, and `POST /webhooks/github` keep their existing behavior. GitHub webhook authentication remains HMAC-based and separate. `apps/registry-api` must not import `modules/*`, Better Auth server configuration, database clients, or secrets.

`/register` is a truthful GitHub sign-up/sign-in entry point. `/forgot-password` states that password reset is unavailable under GitHub-only auth and offers GitHub sign-in and support guidance. No fake success states are permitted.

## Consequences

The client/server auth boundary becomes explicit, repository integration stays distinct from sign-in, and API mutation auth is verified locally without database or secret access. Tests must use controlled fakes because no live OAuth or JWKS calls are available in this environment; the architect approved the final ADR diff.

## Contract note

This is a newly accepted contract, not a transcription of a deleted ADR. The decision text above is the exact clause supplied in `.agents/reports/T-002-A-amendments.md`.
