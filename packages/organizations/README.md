# @simplify-dev/organizations

Framework-independent organization membership and authorization domain.

## Responsibilities

- Defines the organization role and permission vocabulary.
- Evaluates active membership permissions independently from GitHub OAuth and GitHub App access.
- Enforces invitation, acceptance, role-change and removal transitions.
- Prevents administrators from creating or removing owner/admin memberships.
- Prevents demotion or removal of the final active organization owner.
- Emits audit events through the same transaction as the membership mutation.

## Persistence contract

The package depends on the `OrganizationStore` transaction port, not a database client. Production adapters must execute each transaction with serializable semantics or lock the organization row before membership/owner-count checks. Membership writes and audit events must commit or roll back together.

The package intentionally contains no in-memory production adapter. Tests use an isolated transactional fake. PostgreSQL schema and migrations belong to `@simplify-dev/database`.

The membership service also exposes authorized member-directory reads and the current user's pending-invitation list. Member discovery is permission-checked with `organization.read`; invitation acceptance receives the authenticated session user ID from the transport adapter. Removal can revoke active memberships or cancel pending invitations while retaining the last-active-owner invariant. These operations emit distinct `membership.removed` and `membership.invitation_cancelled` audit actions so downstream history views can distinguish access revocation from an invitation being withdrawn.

## Security boundary

Callers must supply the authenticated Simplify session identity as the actor. Invitation acceptance must use the authenticated user ID from the session, not an invitee ID trusted from request input. This package does not validate sessions, invitation tokens, GitHub installations or repository permissions; those checks belong to their respective server boundaries.
