# ADR-023 — Organization-first ownership and authorization

- **Status:** Accepted product decision; supersedes the user-scoped workspace ownership portion of ADR-017.
- **Related work:** [#14](https://github.com/the-mindful-dude/simplify/issues/14), [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#21](https://github.com/the-mindful-dude/simplify/issues/21).

## Context

Simplify supports individual creators and teams. Assets, libraries, recipes and private publication records need durable ownership that does not depend on one member's continued participation.

A GitHub account is the external source-control integration for a Simplify organization. It must not be confused with a user's OAuth identity, a GitHub App installation, an individual repository or the Simplify organization's ownership boundary.

## Decision

A Simplify organization is the primary ownership, membership, authorization and private-visibility boundary.

Users authenticate and may link a GitHub identity. Users create or join Simplify organizations and receive permissions through organization membership and roles. Organization-owned assets, libraries, recipes and publication records remain owned by the organization when a member leaves.

Each Simplify organization connects a GitHub account (a GitHub user or GitHub organization) as its GitHub integration. This is an organization-level account connection used to discover repositories and establish the account context for GitHub App authorization.

Repositories are not permanently linked to the Simplify organization as a prerequisite for ownership. An authorized member selects a repository for a particular validation or publication. The resulting publication record captures the repository identity and exact commit provenance. A repository may appear in many publication records without becoming the organization's canonical GitHub connection.

GitHub OAuth identity, GitHub App installation and Simplify organization authorization are separate:

- OAuth establishes a user's linked external identity and/or sign-in method.
- The organization GitHub account connection identifies the external GitHub account integrated with that Simplify organization.
- GitHub App installation authorizes technical access to repositories in its installation scope.
- Simplify membership and role policy authorize actions against organization data.

GitHub account permissions alone do not grant Simplify organization permissions. Organization permission alone does not grant GitHub repository access. Both checks are required for a publication.

Personal publishing namespaces may exist for individual creators. Workspaces may be added later as optional organizational containers, but are not a required MVP ownership entity and are never an authorization boundary.

## Membership authorization implementation

The framework-independent `@simplify-dev/organizations` package owns the role/permission matrix and membership lifecycle rules. Its service supports authorization decisions, invitation creation and acceptance, role changes and membership removal. Membership mutations and audit events are issued through one transaction contract.

The transaction contract requires serializable organization membership changes (or an organization-row lock) so concurrent owner removals/demotions cannot violate the last-active-owner invariant. The service does not treat GitHub identity or installation access as Simplify membership. Invitation acceptance must be invoked with the authenticated session user ID; transport adapters must not accept an arbitrary invitee identity from an untrusted request body.

This package is a domain implementation, not a production persistence adapter. PostgreSQL schema, migrations, durable transactions, session integration and API route enforcement remain required.

## Consequences

The database and API must model organization membership, the organization's GitHub account connection, GitHub App installation authorization, publication source snapshots and immutable publication records as distinct concepts. A disconnected GitHub account blocks future repository discovery and publication but does not transfer ownership, delete organization assets or invalidate already published releases.

The localStorage workspace fixture is only a UI prototype and must not become production tenancy. Public assets remain browseable without authentication; private content and mutations require server-enforced organization authorization.
