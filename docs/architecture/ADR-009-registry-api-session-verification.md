# ADR-009: Registry API session-token verification

- Status: Accepted
- Date: 2026-12-22
- Tracking: [#21 — Organization-first identity, membership and authorization](https://github.com/the-mindful-dude/simplify/issues/21)

## Context

The registry API needs to authorize organization-scoped requests without importing frontend modules, Better Auth server configuration, or database internals. GitHub webhook signatures authenticate GitHub delivery and are not end-user credentials. GitHub OAuth identity, organization GitHub account connections, GitHub App installations, and Simplify organization membership remain separate concepts.

The organization domain and PostgreSQL membership store already define role permissions. The missing API boundary is a trusted actor identity derived from an authenticated session rather than a caller-provided user ID.

## Decision

The registry API verifies bearer JWTs locally against an explicitly configured HTTPS JWKS endpoint. The verifier:

- Accepts RS256 only.
- Requires a matching RSA signing key identified by `kid`.
- Verifies the cryptographic signature before returning an identity.
- Requires exact issuer and audience matches.
- Requires a non-empty, bounded `sub` and a valid future `exp`.
- Enforces `nbf` when present.
- Caches the provider's JWKS for five minutes and fails closed when verification material is unavailable.

The verified `sub` becomes the user ID supplied to the organization membership domain. API callers cannot override the actor with a request parameter or body field.

The first protected API surface is:

`GET /v1/organizations/{organizationId}/access`

It returns the caller's membership role/status and a permission snapshot derived from one organization membership read. Missing or inactive memberships do not receive permissions. The domain service resolves the entire permission set inside one transaction rather than opening one transaction per permission.

The endpoint requires `AUTH_JWKS_URL`, `AUTH_ISSUER`, `AUTH_AUDIENCE`, and the existing `DATABASE_URL`. Webhook signature verification remains independent and unchanged.

## Boundaries and consequences

- The API remains independent of Better Auth and frontend modules.
- Better Auth remains the planned end-user identity/session provider in the web application; its server adapter and durable user/session schema are not implemented by this decision.
- The configured identity provider must issue a signed token whose stable `sub` matches the user ID used by organization membership records.
- A JWKS outage prevents protected access requests from being authorized; the API returns a service-unavailable response rather than trusting unverified claims.
- The access snapshot is a read model for Studio. Every future mutation and private-resource read must independently enforce its required permission at the API boundary; a client-side snapshot is never authorization.
- GitHub webhook authentication and GitHub App authorization remain separate from end-user session verification.

## Follow-up

Implement the Better Auth server-only adapter, persist authenticated user identities and sessions, define the token issuance/audience contract, and apply server-side permission checks to organization membership, GitHub connection, asset editing, and publication operations.
