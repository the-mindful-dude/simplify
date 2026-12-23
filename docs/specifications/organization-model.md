# Organization and Authorization Model

Status: target MVP tenancy contract. Organization identity and authorization are tracked in [#21](https://github.com/the-mindful-dude/simplify/issues/21); GitHub account integration and publishing are tracked in [#17](https://github.com/the-mindful-dude/simplify/issues/17).

## 1. Purpose

Simplify organizations are the ownership, membership, authorization and private-visibility boundary for team-owned assets and publishing.

Each Simplify organization connects a GitHub account as its GitHub integration. Repositories are selected as source targets for individual publication operations; a repository is not the organization's GitHub connection or ownership boundary.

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
- The organization's GitHub account connection configuration.
- Publication, validation and audit records.
- Private collections and associated policies.

Organization ownership survives member removal or departure.

### Organization GitHub account connection

A connection between one Simplify organization and one GitHub account identity (a GitHub user or GitHub organization). It is the organization-level integration context used to discover repositories and request GitHub App access.

Persist the stable GitHub account ID, login/name snapshot, account type, GitHub App installation ID(s), granted permissions, connection status, connected-by actor, timestamps, last successful authorization check and revocation/disconnection metadata. Treat mutable account names and URLs as display metadata, not identity keys.

The connection does not permanently associate every accessible repository with the Simplify organization. It does not grant Simplify organization membership or roles.

### GitHub App installation

A GitHub App installation that grants technical access to repositories within its installation scope. It is distinct from user OAuth identity, the organization's account connection and Simplify membership. Installation permissions and repository selection must be checked at operation time.

### Publication source selection

A source selection made by an authorized member for a specific validation or publication operation. It records the GitHub repository's stable ID, owner/name/URL snapshot, selected ref, resolved commit SHA, explicit manifest path(s), optional tag/release reference and the organization GitHub account connection used for authorization.

This is operation/release provenance, not a permanent repository-to-organization link. A repository can be selected for multiple publications, including publications by different Simplify organizations when each has independently valid authorization.

### Publisher namespace

A stable namespace under which assets are addressed. Organization publishers are owned by the organization, not by an individual member. Personal namespaces may be supported separately for individual creators.

### Asset and library records

Asset and library identities are separate from source repositories. One repository may declare multiple assets; one library may group multiple independently versioned assets. Source movement must not silently change public asset identity.

### Publication record

An immutable record of a published asset/library version, linked to an organization/publisher, exact GitHub repository identity, commit SHA, manifest path, release reference, validation results and artifact integrity. It remains owned by the organization independently of the continued availability of the source connection.

### Membership

A relationship between a user and an organization. Membership has a role, status, invited/accepted timestamps and audit history. Removing a user revokes their organization permissions but does not transfer ownership of the organization's content.

## 3. Roles and permissions

The MVP should define a small role set and enforce permissions at the API/domain boundary. Suggested default roles:

| Role       | Responsibility                                                                              |
| ---------- | ------------------------------------------------------------------------------------------- |
| Owner      | Full organization control, ownership-sensitive operations and deletion/transfer policy.     |
| Admin      | Manage members, settings and the GitHub account connection; administer assets and releases. |
| Publisher  | Create/validate assets and publish authorized releases.                                     |
| Maintainer | Manage assigned assets, documentation, previews and drafts.                                 |
| Member     | Read organization information and access assets permitted by visibility policy.             |

Suggested explicit permissions include:

- `organization.read`
- `organization.settings.manage`
- `members.invite` and `members.remove`
- `github.account.connect` and `github.account.disconnect`
- `assets.create`, `assets.update` and `assets.validate`
- `assets.publish` and `assets.deprecate`
- `private_assets.read`

Repository discovery and publication additionally require valid GitHub account/installation access. Do not model repository link/unlink permissions as organization ownership operations.

## 4. GitHub identity, account connection and repository authorization

An operation may require all of the following independent facts:

1. The user is authenticated as a Simplify user; a linked GitHub OAuth identity may be used for sign-in.
2. The user has active membership and the appropriate permission in the target Simplify organization.
3. The target organization has a valid GitHub account connection.
4. A GitHub App installation authorized through that account can access the selected repository.
5. The selected repository/ref resolves to the requested exact commit and declared manifest paths.

None of these facts substitutes for the others. GitHub OAuth sign-in and GitHub App installation authorization remain separate flows, even if they share an application registration. Installation tokens and secrets are server-only.

## 5. Visibility and public discovery

Public assets can be browsed without authentication. Private assets require authorized organization membership and the relevant read permission. Internal assets may be restricted to specified organization roles or integrations.

A public asset can be published by an organization while source code remains in a private GitHub repository. Simplify stores derived publication artifacts and provenance; access to those artifacts follows the asset's Simplify visibility policy.

## 6. Workspace position

A workspace is not an MVP ownership or authorization entity. It may later be introduced as an optional organizational container for projects, collections or workflows. If implemented, it belongs to an organization and never replaces organization membership.

The existing localStorage workspace selector is only a development UI fixture. It carries no authority and must not be used for security decisions.

## 7. Authorization invariants

- Every organization-owned record has an explicit organization owner.
- A user cannot read, modify, publish or administer records in another organization without explicit access.
- Removing membership revokes future access immediately according to session policy.
- Connecting or disconnecting a GitHub account requires an authorized organization role.
- Repository access is checked through the connected account's GitHub App installation for each source operation.
- Repository selection does not create a permanent organization/repository ownership link.
- A publication records an immutable source repository ID and commit SHA.
- Disconnecting GitHub blocks future source operations but does not delete or invalidate prior publications.
- Organization content survives member departure.
- Private metadata and artifacts are never served from a public shared cache.
- Ownership changes and privileged actions are auditable.

## 8. Membership invitation lifecycle

The current Studio membership workflow invites an existing Simplify account by its verified email address. The API authorizes `members.invite` before looking up an email, preventing unauthorized account enumeration. Pending membership records are bound to the stable Simplify user ID, not to an email string or caller-supplied identity. Invitations are shown to that authenticated user in Studio and can only be accepted using the user ID derived from their Better Auth session. A request body cannot select the invitee identity.

Owners may invite any role, including owner and admin. Admins may invite publisher, maintainer and member roles only. Owners may change roles; owners and admins may remove eligible members subject to the owner/admin safeguards. Removing a pending membership cancels the invitation and emits `membership.invitation_cancelled`; removing an active membership emits `membership.removed`. All state changes and audit events share the organization transaction.

Invitation delivery is currently in-product. Email notification delivery, invitations for people without an existing Simplify account, and expiring/revocable email-link tokens are not implemented and must not be implied by the current UI.

## 9. Implementation boundaries

- Authentication provider/session handling belongs in the auth boundary.
- Organization membership and permissions belong in the identity/organization domain.
- PostgreSQL schema and migrations belong in the database package.
- GitHub OAuth, account connection and App installation access belong in the GitHub integration.
- Publication source selection and provenance belong to the publication/registry domain.
- Frontend Studio code consumes safe organization/member/connection projections and cannot connect directly to database internals.
