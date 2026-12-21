# GitHub Account Connection Contract

Status: target MVP integration contract. Implementation is tracked in [#17](https://github.com/the-mindful-dude/simplify/issues/17) and organization authorization in [#21](https://github.com/the-mindful-dude/simplify/issues/21).

## 1. Purpose and terminology

A Simplify organization connects a GitHub account as its GitHub integration. This is an organization-level account connection, not a repository connection.

Use these terms consistently:

- **GitHub OAuth identity:** an external GitHub user identity linked to a Simplify user, potentially used for sign-in.
- **Organization GitHub account connection:** the GitHub user or GitHub organization account integrated with one Simplify organization.
- **GitHub App installation:** technical authorization granted by GitHub for the app to access repositories within the installation scope.
- **Repository selection:** an ephemeral or persisted draft choice of repository/ref/manifest paths for a validation or publication operation.
- **Publication source snapshot:** immutable provenance stored on the resulting validation/publication record.

Do not use repository-link terminology for the organization-level GitHub integration. Existing repository-link persistence contracts are legacy foundations and must be reconciled rather than treated as the target model.

## 2. Connection ownership and cardinality

- A GitHub account connection belongs to exactly one Simplify organization.
- The MVP supports one active GitHub account connection per Simplify organization. Multiple accounts can be considered later through an explicit collection model.
- A GitHub account may be connected to multiple Simplify organizations only through separately authorized connection records.
- A connection references a stable GitHub account ID and account type (`User` or `Organization`). Login, display name and avatar are mutable metadata.
- The connection records the GitHub App installation ID(s), granted permissions, installation account identity and current connection health.
- The connection does not change the ownership of Simplify assets or grant organization membership.

## 3. Authorization checks

Connecting, reconnecting, inspecting privileged details or disconnecting requires an authenticated Simplify user with the appropriate organization permission.

Repository discovery and publication require independent verification of:

1. Current Simplify user session.
2. Active organization membership and required permission.
3. Active organization GitHub account connection.
4. GitHub App installation identity and granted repository permissions.
5. Selected repository identity and access.
6. Exact resolved commit and valid manifest/file declarations.

Never infer Simplify permissions from GitHub account ownership or repository administration. Never infer GitHub repository access from Simplify organization ownership.

## 4. Lifecycle and state

Recommended connection states:

| State          | Meaning                                                                         | Allowed next states                   |
| -------------- | ------------------------------------------------------------------------------- | ------------------------------------- |
| `pending`      | Connection flow started but not yet verified.                                   | `active`, `failed`, `disconnected`    |
| `active`       | Account identity and required installation access are verified.                 | `degraded`, `revoked`, `disconnected` |
| `degraded`     | Some repositories/permissions are unavailable; account connection still exists. | `active`, `revoked`, `disconnected`   |
| `revoked`      | GitHub installation or account authorization has been revoked or suspended.     | `pending`, `disconnected`             |
| `failed`       | Initial connection could not be completed.                                      | `pending`, `disconnected`             |
| `disconnected` | Organization intentionally removed the integration.                             | `pending`                             |

State transitions must be auditable and idempotent. Webhooks may update observed installation state, but only an authorized organization action may initiate a new account connection or intentionally disconnect it.

## 5. Repository discovery and selection

Repository discovery queries GitHub using the connected account and valid App installation context. Results are paginated and include stable repository ID, owner/name, visibility, archived status, default branch and permission capability where available.

Discovery does not create repository-link records. A user selects a repository in the context of a draft, validation request or publication request. The selection must capture:

- Stable repository ID and owner/name snapshot.
- Requested branch, tag or release ref.
- Resolved exact commit SHA.
- Root library manifest path or explicit asset manifest paths.
- Selected assets/library identities and requested versions.
- Initiating actor and organization authorization decision.

Repository choices should be revalidated at publication time. A stale UI selection or cached permission result is not sufficient authorization.

## 6. Publication and immutable provenance

The publication service uses the selected repository and exact commit to read explicit manifest paths and declared files. It must not recursively scan repository trees or local/server filesystems.

Each publication stores the organization ID, account connection ID, stable repository ID, owner/name snapshot, manifest paths, exact commit SHA, optional tag/release marker, actor, validation result, artifact integrity and publication timestamp.

Published artifacts are stored independently of the live GitHub connection. Disconnecting the account, revoking the installation or losing repository access blocks future source reads but does not erase already published content or provenance, subject to legal and security requirements.

Ordinary push events do not trigger asset synchronization or publication. A Release/tag webhook may request publication only if an explicit organization policy enables that repository/ref. The webhook must invoke the same authorization and validation pipeline as Studio and CLI.

## 7. Disconnect and recovery

Disconnecting an account connection:

- Requires the relevant organization permission.
- Revokes or removes the integration's installation credentials according to GitHub's supported lifecycle.
- Stops repository discovery and future publication using that connection.
- Cancels or safely fails in-flight source operations that have not reached an immutable validated snapshot.
- Preserves assets, organization ownership, publication history, stored immutable artifacts and historical source provenance.
- Records actor, timestamp and reason where available.

Reconnect creates or reactivates an account connection only after identity and installation permissions are verified. It must not silently recreate historical repository links or rewrite old release provenance.

## 8. API and Studio boundaries

Organization settings expose safe connection status, account identity metadata, granted permissions and disconnect/reconnect actions. They must never expose installation tokens, private keys or OAuth secrets.

Publication flows expose repository discovery, repository/ref/manifest selection, validation results and publication history. A repository picker is not an organization settings repository-management page.

API operations should include organization-scoped connect/status/disconnect, repository discovery, ref resolution, publication validation and publication creation. Exact route names belong in the versioned OpenAPI contract.

## 9. Required tests

- Connect GitHub user and organization accounts.
- Reject connect/disconnect from users without organization permissions.
- Reject access when the App installation does not cover the selected repository.
- Verify paginated repository discovery.
- Verify selection does not create permanent organization/repository association records.
- Resolve mutable refs once and ensure all reads use the exact commit SHA.
- Reject stale or revoked permissions at publication time.
- Verify duplicate webhook delivery is idempotent.
- Verify ordinary pushes do not create synchronization records or releases.
- Verify explicitly configured Release/tag events use the same authorization pipeline.
- Verify disconnect blocks future source operations but preserves immutable publications.
- Verify reconnect does not rewrite prior provenance.
