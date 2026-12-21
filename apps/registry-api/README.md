# @simplify-dev/registry-api

Node.js HTTP service for registry transport and GitHub webhook ingestion. The current implementation is an early webhook/health boundary, not the complete hosted registry API.

## Current endpoints

- `GET /healthz` — process health response.
- `POST /webhooks/github` — signature-verified GitHub webhook ingestion.

The current request handler defaults to an in-memory webhook delivery store unless a store is explicitly injected. Durable delivery persistence, full retry orchestration, public registry read endpoints, authenticated publishing endpoints and immutable artifact distribution are not implemented by this service yet.

## Intended responsibilities

- Versioned public registry reads and discovery.
- Version/versioned manifest and declared artifact retrieval.
- Authorized publication and validation coordination.
- GitHub webhook ingestion and explicitly configured publication orchestration.
- Stable error contracts, pagination, rate limits and cache behavior.

## Boundaries

- Depends on registry and GitHub integration contracts.
- Must not import frontend `modules/*`, React UI or Better Auth server internals.
- Must not own or redefine the provider-neutral asset model.
- Must enforce public/private visibility and organization authorization at the API boundary.
- GitHub source reads occur through the connected organization GitHub account, selected repository, exact commit and explicit manifest paths.
- Ordinary push webhooks must not trigger asset synchronization; release events may trigger publication only under explicit organization policy.
- Must not scan local/server filesystems or recursively scan repositories to discover assets.
- Must never execute repository or registry-provided code in the API process.
- Webhook authentication remains signature-based and separate from end-user sign-in.

## Tracking

- [#17](https://github.com/the-mindful-dude/simplify/issues/17) — organization GitHub account integration and explicit publishing.
- [#19](https://github.com/the-mindful-dude/simplify/issues/19) — hosted registry API and distribution.
- [#21](https://github.com/the-mindful-dude/simplify/issues/21) — organization authorization.
