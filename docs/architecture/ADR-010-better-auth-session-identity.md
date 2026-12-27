# ADR-010: Better Auth identity and registry API session bridge

- Status: Accepted
- Date: 2026-12-22
- Tracking: [#21 — Organization-first identity, membership and authorization](https://github.com/the-mindful-dude/simplify/issues/21)

## Context

The organization domain and registry API already authorize a stable user ID, but the web application did not yet persist user identities or sessions. A registry API bearer token must be derived from an authenticated browser session, not from caller-provided identity data. The registry API must remain independent of Better Auth and frontend modules.

## Decision

The private `@simplify-dev/module-auth` module owns Better Auth configuration and exposes two deliberate entry points:

- `@simplify-dev/module-auth/client` is browser-safe and contains only the Better Auth client.
- `@simplify-dev/module-auth/server` is guarded by `server-only`, owns the Better Auth server instance, connects to PostgreSQL through `@simplify-dev/database`, and issues registry API tokens.

Better Auth uses the existing GitHub App OAuth client credentials for end-user GitHub sign-in. This OAuth identity is distinct from GitHub App installation authorization and from Simplify organization membership. The OAuth callback is `/api/auth/callback/github`.

Better Auth persists users, sessions, OAuth accounts and verification records in dedicated PostgreSQL tables. The stable Better Auth user ID is the identity key used by organization memberships.

The web edge exposes Better Auth through the Next.js catch-all route. A separate session-protected endpoint, `GET /api/auth/token`, exchanges the server-verified Better Auth session for a five-minute RS256 bearer token. The endpoint does not accept a subject from the caller. The signing key remains in the web server environment. The matching public JWK is exposed at `/.well-known/jwks.json`.

The registry API continues to verify tokens locally against HTTPS JWKS, issuer and audience configuration. It does not import Better Auth or database internals. Local development may use HTTP JWKS only when the URL host is localhost; production remains HTTPS-only.

## Security and operations

- Better Auth sessions are stored in PostgreSQL and use HTTP-only cookies managed by Better Auth.
- The API token endpoint returns `Cache-Control: private, no-store` and checks request origins against the configured trusted-origin set.
- API tokens are short-lived and scoped to the registry API audience.
- The JWKS endpoint publishes only the public RSA key.
- Signing key rotation must preserve old public keys until all tokens signed by them have expired. The current single-key configuration is an MVP limitation; rotation support is a follow-up.
- GitHub OAuth account tokens are stored by Better Auth in the auth account table. Production PostgreSQL must use encrypted storage/backups and tightly restricted access. These tokens are not exposed to browser code.
- The organization membership store remains the authority for Simplify permissions.

## Consequences

- The web application can establish durable Simplify identities and sessions.
- Registry API actor IDs can now be issued from verified Better Auth sessions with no frontend trust.
- The web app owns the auth route adapter; no Better Auth or database dependency is introduced into `apps/registry-api`.
- Organization-scoped mutations and private reads still need their own API permission checks; the permission snapshot is not an authorization substitute.
