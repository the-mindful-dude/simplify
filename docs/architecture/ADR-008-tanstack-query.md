# ADR-008 — TanStack Query as the web data/cache layer

- **Task/ADR:** T-003 / ADR-008
- **Status:** Accepted (ratified)
- **Date:** 2026-11-23
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-008-tanstack-query.md`.

## Context

Registry filter, sort, selection, and detail state lived in one client component; no data cache dependency existed. The redesign needs domain-owned loading/error/empty states, request deduplication and invalidation, and one server data entry point without duplicated registry path logic.

## Decision

- Adopt `@tanstack/react-query` as the single web data/cache library; no SWR, Redux, Zustand, or hand-rolled request cache.
- `modules/core` owns `createAppQueryClient()` and the `AsyncState<T>`/`RepositoryError` contracts; it must not export a module-global `QueryClient`.
- `modules/app` owns the provider, with one client per browser session and one per request; cross-request cache sharing is forbidden.
- Each domain owns its query-key namespace and hooks; core owns only a key helper type. Server components prefetch/hydrate the same keys the client hooks read through the same repository.
- Loading, error, and empty presentation primitives live in `@simplify-dev/ui`; domains own only state mapping and content.

## Consequences

Queries and states become domain-owned with deduplication and invalidation, and server/client paths share one key contract. A new dependency and hydration wiring are required, and tests must prove per-request client isolation and domain key namespacing.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
