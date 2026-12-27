# ADR-019 — Local-only delivery and manual deploy

- **Task/ADR:** T-003 / ADR-019
- **Status:** Accepted — user decision (2026-11-28); architect approved the landed diff.
- **Owners:** user decision; coordinator documentation
- **Source:** newly accepted contract from `.agents/reports/T-002-A-amendments.md`.

## Context

The repository previously described unconditional push-after-commit behavior. The user requires incremental local commits with explicit authorization boundaries and manual deployment ownership.

## Decision

Repository agents commit coherent work only when requested and never push, open pull requests, or deploy without explicit authorization. Vercel and Render deployments are manual user operations; agents may prepare deployment configuration only when separately requested and reviewed. Completion evidence records local commit hashes and explicitly states when push/deploy was intentionally not performed. This decision supersedes the unconditional push-after-every-commit rules in the Git workflow.

## Consequences

Delivery is reviewable and local-first, authorization boundaries are explicit, and completion evidence must distinguish a local commit from a pushed or deployed change. Deployment configurations can be prepared without implying that deployment occurred.

## Contract note

This is a newly accepted contract, not a transcription of a deleted ADR. The decision text above is the exact clause supplied in `.agents/reports/T-002-A-amendments.md`.
