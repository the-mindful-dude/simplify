# @simplify-dev/module-auth

Private authentication module for the Simplify web application.

## Public entry points

- `@simplify-dev/module-auth/client` — browser-safe Better Auth client. It does not import server configuration, database code or secrets.
- `@simplify-dev/module-auth/server` — server-only Better Auth instance, session access, API-token exchange and public JWKS document. It is guarded by `server-only` and must never enter a client bundle.

## Identity and sessions

Better Auth uses the PostgreSQL tables owned by `@simplify-dev/database`. GitHub OAuth authenticates the Simplify user; it does not grant GitHub App installation access or Simplify organization permissions. The stable Better Auth user ID is the subject used by organization memberships.

The web application exposes Better Auth through the Next.js catch-all route. The GitHub OAuth callback is `{BETTER_AUTH_URL}/api/auth/callback/github`. The GitHub App OAuth client ID and secret are reused for end-user sign-in and must remain server-side.

## Registry API tokens

A signed-in browser exchanges its Better Auth session for a short-lived RS256 access token through `GET /api/auth/token`. The endpoint derives the subject from the server-verified session; it does not accept a user ID from the caller. Tokens expire after five minutes. Browser consumers should use `getRegistryApiAccessToken()` from the client entry point: it coalesces concurrent exchanges, refreshes before expiry and caches only in memory. Call `clearRegistryApiAccessTokenCache()` when signing out.

The public key is exposed at `/.well-known/jwks.json`. The registry API verifies tokens against that JWKS URL, configured issuer and audience. Only the RSA public key is published. The signing private key must never be exposed to the browser or registry API.

## Required configuration

- `DATABASE_URL`
- `BETTER_AUTH_URL`
- `BETTER_AUTH_SECRET` (at least 32 characters)
- `GITHUB_APP_CLIENT_ID`
- `GITHUB_APP_CLIENT_SECRET`
- `AUTH_JWT_PRIVATE_KEY` (RSA private key in PEM format; escaped newlines are accepted)
- `AUTH_JWT_KEY_ID`
- `AUTH_ISSUER`
- `AUTH_AUDIENCE`
- `AUTH_JWKS_URL` in the registry API environment

The registry API permits HTTP JWKS URLs only for localhost during non-production development. Production JWKS URLs must use HTTPS.
