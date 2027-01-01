# @simplify-dev/web

The Simplify public website and authenticated Studio. These are separate experiences with distinct route layouts, navigation and authorization boundaries.

## Public experience

The public website provides the product landing page, anonymous registry discovery, publisher/library/asset/recipe pages, documentation, previews and copyable CLI installation commands.

Public asset browsing must not require an account. Private assets are served only after API authorization.

## Authenticated Studio

Studio is the organization-oriented management area for assets, libraries, recipes, drafts, previews, releases, the organization's GitHub account connection, repository discovery/selection and publication history, members and settings. It uses the authenticated application shell and server-enforced organization permissions. Repositories are selected as release sources; they are not permanently connected to the organization.

The authenticated AppShell must not wrap public pages globally.

## Boundaries

- Consumes registry data through the registry domain/API contract; it must not maintain a separate asset catalog.
- The current server-side on-disk registry adapter is transitional fixture/local-tooling behavior. It is not the production registry source and must be removed from the production path.
- Renders the platform through `@simplify-dev/ui` and semantic tokens from `@simplify-dev/tokens`.
- Must not import CLI internals or use the database directly from browser code.
- Must not execute untrusted asset preview code in a privileged web process.
- Public layout and Studio layout are separate.

## Current implementation

- `/` is a standalone public product homepage. It is not wrapped in the authenticated AppShell and does not read from the local registry adapter.
- `/explore` reads the anonymous public catalog from the registry API. Search, category and publisher filters are server-rendered; pagination uses the API's opaque keyset cursor. The route validates catalog records before rendering, omits the UI-only `all` category from requests, and provides dedicated loading and error boundaries. Production web deployments must set `REGISTRY_API_URL` to a reachable registry API endpoint; the web container must not use its own loopback address for the API.
- `/assets/{publisher}/{assetId}` renders the latest explicitly public immutable version, including its persisted README, changelog and examples. The page verifies the version artifact and each file's SHA-256 integrity before rendering, and supports a `?version=` selector backed by public version history. Markdown is rendered through a safe subset: raw HTML remains text and only HTTP(S) links become anchors.
- Asset details expose declared preview metadata and scenarios for the selected version, but do not execute preview code. Isolated preview sessions remain future work.
- A copyable terminal command retrieves the exact immutable version payload for inspection. It is not presented as an installation command: remote CLI installation and dependency resolution are not implemented yet.
- The authenticated AppShell is scoped to `/studio`; sign-in remains a separate public route.
- The catalog and detail pages use the server-only `REGISTRY_API_URL` to reach the registry API. Host-run development defaults to `http://127.0.0.1:3002`; Docker Compose explicitly routes web containers to `http://registry-api:3002`. The Compose stack includes PostgreSQL for public catalog persistence. Run the database migrations explicitly before expecting catalog reads to succeed.
- The public asset detail page does not claim that remote installation is available. The CLI remote client, copyable install workflow and preview execution are separate implementation work.

The older filesystem registry adapter remains isolated in the registry domain's server-only compatibility path and is not used by the public homepage, Explore page or public asset detail route.

## Tracking

- [#18](https://github.com/the-mindful-dude/simplify/issues/18) — preview system.
- [#19](https://github.com/the-mindful-dude/simplify/issues/19) — hosted registry API.
- [#21](https://github.com/the-mindful-dude/simplify/issues/21) — organization identity and authorization.
- [#22](https://github.com/the-mindful-dude/simplify/issues/22) — public discovery and authenticated Studio.

## Authentication implementation

- GitHub sign-in is handled by Better Auth at `/api/auth/*`.
- The sign-in page is `/sign-in`; authenticated Studio entry is `/studio`.
- Better Auth user, session, account and verification records are stored in PostgreSQL through the private auth module.
- `GET /api/auth/token` exchanges the current server-verified session for a five-minute registry API bearer token.
- `/.well-known/jwks.json` publishes the public signing key used by the registry API.
- Configure the GitHub App OAuth callback as `{BETTER_AUTH_URL}/api/auth/callback/github`.

The auth module and token bridge are documented in `modules/auth/README.md` and ADR-010. Authentication does not grant organization membership or permissions. Studio organization listing and creation are backed by the PostgreSQL organization store; each new organization, its initial owner membership and its audit event are committed atomically. The authenticated session supplies the creator identity, and organization listings include only active memberships. Organization membership administration is available through authenticated member APIs and Studio: owners/admins can invite existing verified Simplify accounts, active members can inspect the directory, owners can change roles, and authorized managers can remove members or cancel pending invitations. Invitees see pending invitations in Studio and accept them using their own verified session identity; the API never accepts an invitee ID from the request body. Invitation delivery is currently in-product rather than email-based. Studio refreshes the signed-in user's organization directory after invitation acceptance, role changes or membership removal so changed access is reflected without requiring a manual page reload. GitHub connection operations remain gated on their dedicated authorization workflows.

The registry header links to `/sign-in`. The authenticated `/api/organizations` route lists active organization memberships and creates organizations using the verified Better Auth session identity; it never accepts a caller-supplied creator ID. Organization creation, first-owner membership and the `organization.created` audit event share one PostgreSQL transaction. Responses are private and non-cacheable, and creation requests require a trusted same-origin JSON request. Browser code should use `getRegistryApiAccessToken()` from `@simplify-dev/module-auth/client` to obtain the API bearer token. The helper coalesces concurrent exchanges, refreshes before expiry and keeps the token in memory only; sign-out clears its cache.
