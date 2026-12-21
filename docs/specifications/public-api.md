# Public Registry API Contract

Status: target MVP API contract. The current HTTP service does not yet implement this API. Implementation and machine-readable API documentation are tracked in [#19](https://github.com/the-mindful-dude/simplify/issues/19); shared website/CLI client behavior is tracked in [#20](https://github.com/the-mindful-dude/simplify/issues/20).

## 1. Purpose

The public registry API is the shared transport contract for the Simplify website, CLI and future integrations.

The website and CLI must consume the same asset identity, manifest, version, dependency, documentation, preview and installation metadata. Neither consumer maintains a separate catalog or invents its own interpretation of manifests.

The API exposes validated registry data and immutable distribution artifacts. For the MVP, source data is derived from GitHub repositories linked to Simplify organizations at exact commit SHAs.

## 2. API principles

- Version the public contract under `/v1`.
- Allow anonymous reads of public assets and documentation.
- Enforce organization authorization for private content and all mutation operations.
- Use publisher-qualified asset addresses; keep the stable asset ID and kind inside the returned resource.
- Separate mutable discovery projections from immutable version resources.
- Never expose GitHub installation tokens, private credentials or database implementation details.
- Return stable error codes and actionable validation diagnostics.
- Support pagination, cache validation and immutable artifact URLs.
- Do not provide filesystem browsing or a server-local registry root endpoint.
- Never execute asset or repository code inside the API process.

## 3. Resource identity

An asset is addressed through its publisher namespace and stable asset identity. The user-facing command form may be:

~~~bash
pnpm dlx @simplify-dev/cli add @publisher/blocks/agent-chat
~~~

The publisher-qualified address is a transport/CLI address. The asset manifest's stable category/name ID remains separate from display name and repository location.

A version resource is immutable and bound to:
- Asset identity and publisher.
- Version.
- Owning organization and visibility.
- Source repository identity.
- Explicit manifest path.
- Exact source commit SHA.
- Validated manifest content.
- Artifact and file integrity metadata.
- Documentation and preview references.

## 4. Public read resources

The following paths describe the target resource surface. Exact parameter encoding and response schemas must be finalized in the OpenAPI document before consumers are coupled to them.

| Resource | Purpose |
| --- | --- |
| `GET /v1/assets` | Search and list public assets with filters and cursor pagination. |
| `GET /v1/assets/{publisher}/{kind}/{slug}` | Retrieve asset summary and current public version. |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions` | List available immutable versions. |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}` | Retrieve a pinned version manifest, dependencies, targets and provenance summary. |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}/documentation` | Retrieve structured documentation. |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}/preview` | Retrieve the preview descriptor or safe preview session reference. |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}/artifacts/{path}` | Retrieve a declared immutable artifact file. |
| `GET /v1/libraries` | Search/list public libraries. |
| `GET /v1/libraries/{publisher}/{library}` | Retrieve library metadata and explicitly grouped asset versions. |
| `GET /v1/publishers/{publisher}` | Retrieve a public publisher profile and public assets. |
| `GET /v1/collections/{publisher}/{collection}` | Retrieve a public curated collection. |

Public responses must not reveal private asset names, manifests, existence, repository URLs or content to unauthorized users.

### Search and pagination

Asset search should support filters for asset kind, publisher, language, framework, runtime, platform, compatibility, status and tags. Search results use cursor pagination with a bounded page size and stable ordering.

The discovery index is a projection, not the authoritative source for immutable versions. A missing current index entry must not make a pinned published version unreadable.

## 5. Authenticated organization operations

Mutating or private operations use an authenticated user session and server-side Simplify organization authorization. The API must never trust a client-provided organization ID without validating membership and permissions.

The exact route structure may be refined, but the contract must support:
- Listing organizations accessible to the current user.
- Reading organization members and roles.
- Linking/unlinking a GitHub repository to an organization.
- Listing repository synchronization status.
- Requesting a retry of a failed synchronization.
- Creating and validating drafts.
- Viewing private assets and private versions.
- Authorizing validation and stable publication.
- Managing release visibility, deprecation and compromised status.

GitHub OAuth identity, GitHub App repository installation and Simplify organization membership are distinct authorization inputs. The API must validate each independently.

## 6. Publication and source provenance

For the MVP, GitHub is the canonical source for source code, manifests and history. Publication and synchronization requests resolve a linked repository, an explicit manifest declaration and an exact commit SHA.

The API's publishing pipeline:
1. Verifies organization permission and repository association.
2. Reads the declared library manifest at the requested commit.
3. Reads only explicitly listed asset manifests.
4. Reads only files declared by validated manifests.
5. Validates common asset metadata, type extensions, dependencies, targets, configuration, documentation and preview descriptors.
6. Builds or stores immutable distribution artifacts and computes integrity metadata.
7. Records repository identity, manifest path, commit SHA, publisher, organization, validation results and publication actor.
8. Exposes a stable version only after all required gates pass.

A push may synchronize development state. Stable releases require an authorized release marker or explicit publication action. Publishing the same version twice is idempotent; it must not overwrite an existing immutable version.

The API does not accept arbitrary unlinked local file uploads as a second production source of truth during the MVP. A CLI action may initiate publication, but the published content must resolve to the linked GitHub repository and immutable commit.

## 7. Private access, caching and integrity

- Public asset metadata and artifacts may use shared caches with immutable version keys.
- Private asset responses must use authorization-aware cache policies and must never be stored in a shared public cache entry.
- Private visibility is enforced on every metadata, documentation, preview and artifact request.
- Immutable artifact responses include content type, length and integrity metadata.
- Use ETags or equivalent validators for mutable discovery resources.
- Published versions use immutable cache keys.
- Rate limits and content-size limits apply to both anonymous and authenticated operations.
- No response may reveal local filesystem paths, private credentials or internal exception traces.

## 8. Error contract

Errors use a stable envelope with a machine-readable code, a safe human-readable message and optional structured field issues.

Expected classes include:
- `not_found`
- `unauthorized`
- `forbidden`
- `invalid_request`
- `manifest_invalid`
- `dependency_conflict`
- `incompatible_target`
- `preview_failed`
- `source_unavailable`
- `publication_conflict`
- `rate_limited`
- `internal_error`

Do not leak whether a private asset exists to callers without access. Do not return raw GitHub token errors, absolute server paths or secret environment values.

## 9. Compatibility and OpenAPI

Publish a machine-readable OpenAPI document for the versioned API. Every endpoint must define request/response schemas, authorization requirements, pagination, cache semantics, error codes and immutability behavior.

The website and CLI clients must share these generated or canonical contract types. Schema changes require compatibility tests and deliberate versioning. GitHub SDK types must not leak into API response schemas or core asset contracts.
