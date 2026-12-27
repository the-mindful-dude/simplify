# ADR-025 — Separate public discovery and authenticated Studio experiences

- **Status:** Accepted product decision.
- **Related work:** [#14](https://github.com/the-mindful-dude/simplify/issues/14), [#21](https://github.com/the-mindful-dude/simplify/issues/21), [#22](https://github.com/the-mindful-dude/simplify/issues/22).

## Context

Simplify serves two different jobs: anonymous discovery of reusable software and authenticated management of organization-owned assets and publishing. A persistent application sidebar on the public homepage makes discovery feel like a signed-in dashboard and incorrectly assumes that registry browsing requires an account.

## Decision

The public website and authenticated Studio use separate route groups, layouts, navigation and authorization boundaries.

The public website provides the product landing page, explore/search, asset and recipe details, publisher/library pages, documentation, previews and copyable installation commands. Public content is accessible without authentication; private assets require authorization.

Studio is an authenticated organization-management experience. It provides organization selection and management for assets, libraries, recipes, drafts, previews, releases, repository connections, synchronization status, members and settings.

The authenticated AppShell must not wrap public routes globally. Navigation must contain only implemented routes. Asset and recipe details are durable URLs, not dialog-only states.

## Consequences

The web layout and route structure must distinguish public and authenticated surfaces. Public registry APIs remain independently usable by the CLI. Studio authorization is enforced at server/API boundaries, not by hiding navigation items.
