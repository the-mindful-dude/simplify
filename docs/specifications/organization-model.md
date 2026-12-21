# Organization and Authorization Model

Status: target MVP tenancy contract. Organization identity, membership and authorization are tracked in [#21](https://github.com/the-mindful-dude/simplify/issues/21); repository linking and synchronization are tracked in [#17](https://github.com/the-mindful-dude/simplify/issues/17).

## 1. Purpose

Simplify organizations are the ownership, membership, authorization and private-visibility boundary for team-owned assets and publishing.

A GitHub account is a linked identity and repository authorization provider. It is not a Simplify organization and does not automatically confer Simplify permissions.

## 2. Core entities

### User

A Simplify user account. A user may link one or more external identities, including GitHub. Account identity is not the owner of an organization's assets.

### External identity

A provider identity linked to one Simplify user. For GitHub, retain the stable provider user ID and normalized account metadata. Do not use mutable usernames as the sole identity key.

### Organization

A Simplify ownership and authorization container. An organization has a stable ID, display name, slug, settings, visibility defaults and creation metadata.

Organizations own:
- Organization publisher namespaces.
- Assets, libraries, recipes and templates.
- Repository/source connections.
- Publication and synchronization records.
- Private collections and associated policies.

Organization ownership survives member removal or departure.

### Membership

A relationship between a user and an organization. Membership has a role, status, invited/accepted timestamps and audit history. Removing a user revokes their organization permissions but does not transfer ownership of the organization's content.

### Repository installation

A GitHub App installation that grants the integration access to a selected set of GitHub repositories. It is external authorization state and is not equivalent to organization membership.

### Repository link

An explicit relationship between a GitHub repository, a Simplify organization and a library/source record. It includes stable GitHub repository ID, current owner/name/URL metadata, installation association, configured refs, explicit manifest declaration, synchronization status and last processed commit.

A repository link is created or disconnected only by a member with the required organization permission and valid GitHub App authorization.

### Publisher namespace

A stable namespace under which assets are addressed. Organization publishers are owned by the organization, not by an individual member. Personal namespaces may be supported separately for individual creators.

### Asset and library records

Asset and library identities are separate from source repositories. One repository may declare multiple assets; one library may group multiple independently versioned assets. Source movement must not silently change public asset identity.

### Publication record

An immutable record of a published asset/library version, linked to an organization/publisher, exact GitHub commit, manifest path, validation results and artifact integrity.

## 3. Roles and permissions

The MVP should define a small role set and enforce permissions at the API/domain boundary. Suggested default roles:

| Role | Responsibility |
| --- | --- |
| Owner | Full organization control, ownership-sensitive operations and deletion/transfer policy. |
| Admin | Manage members, settings and repository connections; administer assets and releases. |
| Publisher | Create/validate assets and publish authorized releases. |
| Maintainer | Manage assigned assets, documentation, previews and development synchronization. |
| Member | Read organization information and access assets permitted by visibility policy. |

Roles are policy presets, not the authorization implementation. Sensitive operations should use explicit permission checks such as:
- `organization.read`
- `organization.settings.manage`
- `members.invite`
- `members.remove`
- `repositories.connect`
- `repositories.disconnect`
- `repositories.sync`
- `assets.create`
- `assets.update`
- `assets.validate`
- `assets.publish`
- `assets.deprecate`
- `private_assets.read`

The API must not rely only on UI visibility. Every protected operation checks current membership, role/permission, organization ownership and relevant GitHub repository authorization.

## 4. GitHub identity versus repository authorization

Three independent facts may be required for an operation:

1. The user is authenticated as a Simplify user with a linked GitHub identity.
2. The user has an active membership and the appropriate role in the target Simplify organization.
3. The GitHub App installation can access the repository and the repository is explicitly linked to that organization.

None of these facts substitutes for the others.

GitHub OAuth sign-in and GitHub App installation authorization remain separate flows, even if they share an application registration. Installation tokens and secrets are server-only.

## 5. Visibility and public discovery

Public assets can be browsed without authentication. Private assets require authorized organization membership and the relevant read permission. Internal assets may be restricted to specified organization roles or integrations.

A public API must not reveal private asset identifiers, existence, documentation, preview descriptors, repository URLs or artifacts to unauthorized users.

A public asset can be published by an organization while source code remains in a private GitHub repository. Simplify stores derived publication artifacts and provenance; access to those artifacts follows the asset's Simplify visibility policy.

## 6. Workspace position

A workspace is not an MVP ownership or authorization entity.

It may be introduced later as an optional organizational container for grouping projects, collections or workflows. If implemented, it belongs to an organization. It must not replace organization membership or become an alternative ownership boundary.

The existing localStorage workspace selector is only a development UI fixture. It carries no authority and must not be used to make security decisions.

## 7. Authorization invariants

- Every organization-owned record has an explicit organization owner.
- A user cannot read, modify, publish or administer records in another organization without explicit access.
- Removing membership revokes future access immediately according to session policy.
- Repository association requires both Simplify permission and GitHub App repository access.
- A repository cannot be linked to conflicting organization/library ownership records.
- Organization content survives member departure.
- Private metadata and artifacts are never served from a public shared cache.
- Ownership changes and privileged actions are auditable.
- GitHub repository transfer, rename, deletion or permission revocation changes source connection state, not the owner of already published Simplify assets.

## 8. Implementation boundaries

- Authentication provider/session handling belongs in the auth boundary.
- Organization membership and permissions belong in the identity/organization domain.
- PostgreSQL schema and migrations belong in the database package.
- GitHub OAuth and App installation access belong in the GitHub integration.
- Repository authorization and Simplify authorization are both checked by API/domain services.
- Frontend Studio code consumes safe organization/member projections and cannot connect directly to database internals.
