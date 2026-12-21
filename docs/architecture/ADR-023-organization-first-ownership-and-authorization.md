# ADR-023 — Organization-first ownership and authorization

- **Status:** Accepted product decision; supersedes the user-scoped workspace ownership portion of ADR-017.
- **Related work:** [#14](https://github.com/the-mindful-dude/simplify/issues/14), [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#21](https://github.com/the-mindful-dude/simplify/issues/21).

## Context

Simplify supports individual creators and teams. Assets, libraries, recipes and private repository connections must have durable ownership that does not depend on one member's continued participation.

A GitHub account is useful for sign-in and repository authorization, but it must not be treated as the Simplify organization or the sole authorization authority.

## Decision

A Simplify organization is the primary ownership, membership, authorization and private-visibility boundary.

Users authenticate and may link a GitHub identity. Users create or join Simplify organizations and receive permissions through organization membership and roles. Organization-owned assets, libraries, recipes, repository associations and publication records remain owned by the organization when a member leaves.

GitHub OAuth identity and GitHub App repository installation are separate:
- OAuth establishes the linked user identity.
- GitHub App installation authorizes repository access.
- Simplify membership and role policy authorize actions against organization data.

Repository links belong to an organization and are created or removed only by an authorized member. GitHub permission alone does not grant Simplify organization permissions.

Personal publishing namespaces may exist for individual creators. Workspaces may be added later as optional organizational containers, but are not a required MVP ownership entity and are never an authorization boundary.

## Consequences

The database schema and API authorization checks must model organization membership directly. The localStorage workspace fixture is only a UI prototype and must not become production tenancy. Public assets remain browseable without authentication; private content and mutations require server-enforced organization authorization.
