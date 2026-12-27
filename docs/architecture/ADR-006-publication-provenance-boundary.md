# ADR-006 — Local builds emit unverified provenance; immutable publication records belong to the registry

- **Task/ADR:** T-003 / ADR-006
- **Status:** Accepted
- **Date:** 2026-11-21
- **Owners:** architect
- **Source:** transcribed from `cbaeacd^:.agents/decisions/ADR-006-publication-provenance-boundary.md`.

## Context

The local library builder removed placeholder values but still accepted arbitrary commit SHAs and repository hosts, derived an unbound publisher string, and stamped `immutable: true` without verification. No in-repo consumer trusted that claim, and Phase 8 publishing was blocked on credentials. The publishing responsibility already belonged to the registry/API boundary.

## Decision

- Local build output is a tooling-owned `ProvenanceCandidate` (`source`, attributed `publisher`, `generatedAt`, artifact integrity) with no `immutable` field and no `verified` flag.
- Accept only a 40-hex, non-zero commit SHA normalized to lowercase; allow only `github.com` repository URLs with HTTPS/no credentials/no port/no query/hash and exactly two validated path segments; keep `GITHUB_ACTOR` → maintainer → owner precedence as an attributed claim.
- When `GITHUB_ACTIONS === 'true'` and `GITHUB_REPOSITORY` is set, require it to match the validated manifest repository; this is correlation, not authentication.
- Only the registry publishing service may mint an immutable `PublicationRecord`, after authenticated repository verification, commit/artifact confirmation, publisher binding, and one-time version write.
- No new package, dependency, schema edit, GitHub SDK import, or network/credential use is added to tooling.

## Consequences

The fake immutability claim is removed without credentials, validation is centralized in the builder, and the build/publish boundary becomes explicit. `BuildResult`/`BuildMetadata` gain a `provenance` field, tooling mocks must be updated, and Phase 8 must perform the verification steps before any consumer trusts `immutable`. Local non-Actions values can still be forged; that residual is accepted because the build makes no trust claim.

## Transcription note

This is a concise summary of the recovered decision intent. It does not add requirements beyond the deleted ADR; the original remains recoverable only from git history.
