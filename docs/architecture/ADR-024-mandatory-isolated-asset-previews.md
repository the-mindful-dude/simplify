# ADR-024 — Mandatory isolated asset previews

- **Status:** Accepted product decision.
- **Related work:** [#18](https://github.com/the-mindful-dude/simplify/issues/18), [#22](https://github.com/the-mindful-dude/simplify/issues/22), [#24](https://github.com/the-mindful-dude/simplify/issues/24).

## Context

Preview is a primary part of asset discovery and user trust. Developers must be able to evaluate an implementation before installation. Registry assets are untrusted inputs and must not execute with the privileges of the website, API or authenticated Studio.

## Decision

Every published asset declares a preview appropriate to its kind and target:

- UI components and blocks provide interactive visual previews.
- Recipes provide a preview of the composed result.
- Logic and integration assets provide meaningful contract harnesses or controlled demonstrations.
- Templates provide a preview or reproducible demonstration of the resulting application/feature.

Previews are bound to the exact immutable asset and dependency versions. They use controlled fixtures and do not require production credentials.

Preview execution occurs in a deliberately isolated environment with restricted network access, no ambient filesystem/process access, no Simplify sessions or secrets, resource limits, cancellation and cleanup. An iframe alone is not an isolation guarantee if content runs with the main application origin's privileges.

Publication validates required preview descriptors and scenarios. A required preview failure blocks publication. Unsupported previews must be represented truthfully rather than replaced by fabricated behavior.

## Consequences

Preview metadata, runtime isolation and publication validation become part of the asset contract. Preview execution is a separate responsibility from registry ingestion and must not run in privileged API/web processes. The public detail experience must make previews prominent and accessible.
