# ADR-005 — Credential-free webhook foundation: config, atomic claiming, dispatch, and tunnel boundaries

- **Task/ADR:** T-003 / ADR-005
- **Status:** Accepted
- **Date:** 2026-11-21
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-005-credential-free-webhook-boundaries.md`.

## Context

The webhook receiver previously required all five `GITHUB_APP_*` variables, so a webhook-only local setup failed with `github_app_not_configured`. HMAC signature verification was already isolated and correct, but delivery claiming used non-atomic `has()` followed by `record()`, allowing concurrent duplicate processing. Event parsing was duplicated, repository/installation events recorded only an action without dispatch, and the Cloudflare quick-tunnel boundary was undefined. The architect also accepted Compose interpolation of the five variables from host environment/root `.env.local` with no committed secret values.

## Decision

- Add a separate `loadWebhookReceiverConfig`/`WebhookReceiverConfig` factory that validates only `GITHUB_APP_WEBHOOK_SECRET`; leave the full `loadGitHubAppConfig`/`GitHubAppConfig` contract unchanged.
- Move delivery claiming into `WebhookDeliveryStore.claim()` as a linearizable operation; `record()` only finalizes a claimed delivery. Claimed IDs are not released on downstream failure for this phase, and duplicate deliveries keep the existing `200 status: 'duplicate'` response.
- The webhook handler owns routing of repository/installation events to injected handlers and must reuse the structured parser and `GitHubIntegrationError` codes.
- The Cloudflare quick tunnel is root developer tooling and an untrusted ingress transport, never a runtime dependency of `apps/registry-api/src/**` or `packages/github/src/**`. Verify signatures before parsing or claiming.
- No new webhook or tunnel package is created.

## Consequences

Credential-free signed local delivery becomes possible, duplicate processing is atomically prevented, and inert events become dispatchable. In-memory claiming is process-local only, failed claims are recorded but not retried, and a public tunnel must be treated as unauthenticated until signature verification succeeds.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
