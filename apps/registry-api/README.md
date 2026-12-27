# @simplify-dev/registry-api

Node.js HTTP service for explicit publication, organization-authorized management, visibility-gated public immutable distribution and anonymous public catalog discovery.

## Current endpoints

- `GET /healthz` — process health response.
- `POST /webhooks/github` — signature-verified GitHub webhook ingestion.
- `GET /v1/organizations/{organizationId}/access` — verifies an end-user bearer token and returns the caller's active membership role plus the organization's permission snapshot.
- `GET /v1/organizations/{organizationId}/github/connection` — requires `github.account.read`; inspects the connected GitHub App installation and returns a cache-disabled connection summary.
- `GET /v1/organizations/{organizationId}/github/repositories` — requires `github.account.read`; lists repositories accessible to the organization's active GitHub App installation.
- `DELETE /v1/organizations/{organizationId}/github/connection` — requires `github.account.disconnect`; disconnects the organization without deleting historical connection provenance.
- `GET /v1/organizations/{organizationId}/publications?assetId={assetId}&limit={limit}&cursor={cursor}` — requires `private_assets.read`; returns a metadata-only publication history page using a stable opaque keyset cursor (default 20, maximum 50). Asset IDs are URL-decoded from the query string. Responses are private and non-cacheable.
- `PUT /v1/organizations/{organizationId}/assets/{assetId}/visibility` — requires a verified bearer session and `assets.visibility.manage` (owner/admin); explicitly sets an already-published asset to `public` or `private`. New assets default to private. Every actual transition is recorded durably. A public publisher-qualified asset identity can belong to only one organization at a time.
- `GET /v1/public/assets?q={query}&category={category}&publisher={publisher}&limit={limit}&cursor={cursor}` — anonymous public catalog projection over the latest published version of each explicitly public asset. Search matches asset ID, name, description and publisher case-insensitively; category and publisher filters are exact. The default page size is 24, the maximum is 50, and the opaque cursor uses descending publication time/ID order. The response contains only public manifest metadata and artifact integrity/size information, with no organization IDs or source-repository provenance. Responses use `Cache-Control: no-store`.
- `GET /v1/public/assets/{publisher}/{assetId}` — anonymous latest-public-version asset detail projection. It returns the manifest and integrity metadata, but not stored source files or private repository provenance.
- `GET /v1/public/assets/{publisher}/{assetId}/versions` — anonymous metadata-only public version history with bounded keyset pagination. It returns no organization IDs or private repository provenance.
- `GET /v1/public/assets/{publisher}/{assetId}/versions/{version}` — anonymous retrieval of the exact immutable manifest and source files, only while the owning asset is explicitly public. Private assets and absent versions return the same 404. Public responses currently use `no-store` so a visibility revocation takes effect at the API boundary without stale shared-cache copies.
- `GET /v1/organizations/{organizationId}/publications/{assetId}/{version}` — requires a verified bearer session and `private_assets.read`; retrieves the immutable PostgreSQL manifest, provenance, integrity metadata and ordered source files. Encode slashes in the asset ID (for example, `components%2Fbutton`). Returns a uniform 404 for an absent organization-scoped version and uses `private, no-store` caching.
- `POST /v1/organizations/{organizationId}/publications` — requires a verified bearer session and `assets.publish`; resolves one explicitly selected asset manifest and its declared files from the connected GitHub account at an immutable commit, then persists an immutable version and its artifacts. Returns `201` for a new version, `200` for an identical retry, and `409` for a conflicting existing version.
- `POST /v1/organizations/{organizationId}/github/installation` — requires a verified bearer session and `github.account.connect`; creates a one-use, ten-minute state and returns the GitHub App installation URL.
- `GET /github/installation/callback` — consumes the installation state once, rechecks the initiating user's current organization permission, fetches the installation from GitHub and persists the verified account/installation connection.

When `DATABASE_URL` is configured, webhook delivery claims and organization GitHub account connections use PostgreSQL. The production server wires signed installation lifecycle events to the durable connection store and rejects production startup when the database or complete GitHub App configuration is missing. Local development can still use the in-memory webhook adapter when no database is configured.

The installation lifecycle adapter applies suspend, unsuspend and deletion events to every Simplify organization connected through the installation. Its database writes are transactional; a failed write cannot leave organizations sharing an installation with inconsistent connection status.

The publication endpoint accepts only source-selection metadata; clients cannot upload or override the source files being published. It uses the token subject as the actor, checks `assets.publish`, revalidates the active organization GitHub connection and repository identity, and returns a private, non-cacheable publication summary. The persistence layer stores the validated manifest and files in PostgreSQL and verifies their integrity on subsequent reads. This is the first single-asset publication path; multi-asset atomic batches, publisher/library/recipe pages, advanced catalog ranking and preview delivery remain unimplemented. The access endpoint exposes the authenticated permission snapshot. GitHub connection inspection, repository discovery and disconnect are also session-bound and independently authorize their required organization permission. GitHub connection reads use `Cache-Control: private, no-store`. The installation flow stores only a SHA-256 hash of its random state, expires after ten minutes, and atomically consumes the state so callbacks cannot be replayed. The callback derives the GitHub account identity from the authenticated GitHub App API rather than trusting callback query parameters. The GitHub App's configured **Setup URL** must point to the registry API's absolute `/github/installation/callback` URL; `GITHUB_APP_SLUG` is required to generate the installation URL. The callback is a capability URL: its state value is single-use, short-lived and never stored in plaintext. Callback responses set `Cache-Control: private, no-store` and `Referrer-Policy: no-referrer`. A Studio settings interface and client integration with the publication endpoint remain pending.

## Intended responsibilities

- Versioned public registry reads and discovery.
- Version/versioned manifest and declared artifact retrieval.
- Authorized single-asset publication and validation coordination.
- GitHub webhook ingestion and explicitly configured publication orchestration.
- Stable error contracts, pagination, rate limits and cache behavior.

## Boundaries

- Depends on registry and GitHub integration contracts.
- Must not import frontend `modules/*`, React UI or Better Auth server internals.
- Must not own or redefine the provider-neutral asset model.
- Must enforce public/private visibility and organization authorization at the API boundary. Public version delivery must query the persisted visibility policy and must never infer public access from publication existence.
- GitHub connection status and repository discovery must derive the actor from the verified bearer token and require `github.account.read`; disconnect must require `github.account.disconnect`; publication must derive the actor from the verified bearer token and require `assets.publish`.
- Never expose installation tokens or private keys in API responses. Do not cache organization connection or repository responses in shared caches.
- GitHub source reads occur through the connected organization GitHub account, selected repository, exact commit and explicit manifest paths.
- Ordinary push webhooks must not trigger asset synchronization; release events may trigger publication only under explicit organization policy.
- Must not scan local/server filesystems or recursively scan repositories to discover assets.
- Must never execute repository or registry-provided code in the API process.
- Webhook authentication remains signature-based and separate from end-user sign-in.

## Configuration

Production webhook ingestion requires:

- `DATABASE_URL`
- `GITHUB_APP_ID`
- `GITHUB_APP_PRIVATE_KEY`
- `GITHUB_APP_CLIENT_ID`
- `GITHUB_APP_CLIENT_SECRET`
- `GITHUB_APP_WEBHOOK_SECRET`
- `GITHUB_APP_SLUG` — GitHub App slug used to create the account installation URL.

Organization access verification additionally requires:

- `AUTH_JWKS_URL` — HTTPS JWKS endpoint for the configured identity provider.
- `AUTH_ISSUER` — exact expected `iss` claim.
- `AUTH_AUDIENCE` — expected API audience in the token's `aud` claim.

The API accepts RS256-signed JWTs only, validates issuer, audience, subject, expiry and not-before claims, and caches the signing-key set for five minutes. The token subject is treated as the authenticated user ID; callers cannot supply an actor ID in the request. The identity provider must issue tokens with a stable subject matching the user ID persisted by the future Better Auth adapter.

The server closes the shared PostgreSQL pool when the HTTP server closes. Database migrations remain an explicit deployment operation; startup does not migrate the database.

## Tracking

- [#17](https://github.com/the-mindful-dude/simplify/issues/17) — organization GitHub account integration and explicit publishing.
- [#19](https://github.com/the-mindful-dude/simplify/issues/19) — hosted registry API and distribution.
- [#21](https://github.com/the-mindful-dude/simplify/issues/21) — organization authorization.
