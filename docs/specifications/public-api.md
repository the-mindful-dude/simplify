# Public Registry API Contract

Status: target MVP API contract. The HTTP service currently implements health/webhook handling, organization access, GitHub account integration, explicit single-asset publication and organization-authorized immutable version retrieval. The complete public catalog and anonymous distribution surface remain unimplemented. Implementation and machine-readable API documentation are tracked in [#19](https://github.com/the-mindful-dude/simplify/issues/19); shared website/CLI client behavior is tracked in [#20](https://github.com/the-mindful-dude/simplify/issues/20).

## 1. Purpose

The public registry API is the shared transport contract for the Simplify website, CLI and future integrations.

The website and CLI consume the same asset identity, manifest, version, dependency, documentation, preview and installation metadata. Neither consumer maintains a separate catalog or invents its own interpretation of manifests.

The API exposes validated registry data and immutable distribution artifacts. For the MVP, source data is derived from GitHub repositories selected through a Simplify organization's connected GitHub account and pinned to exact commit SHAs.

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

```bash
pnpm dlx @simplify-dev/cli add @publisher/blocks/agent-chat
```

A version resource is immutable and bound to:

- Asset identity and publisher.
- Version.
- Owning organization and visibility.
- GitHub account connection ID used for authorization (internal provenance only).
- Source repository ID and owner/name snapshot.
- Explicit manifest path.
- Exact source commit SHA.
- Optional tag/release marker.
- Validated manifest content.
- Artifact and file integrity metadata.
- Documentation and preview references.

## 4. Public read resources

The following paths describe the target resource surface. Exact parameter encoding and response schemas must be finalized in the OpenAPI document before consumers are coupled to them.

| Resource                                                                       | Purpose                                                                           |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `GET /v1/assets`                                                               | Search and list public assets with filters and cursor pagination.                 |
| `GET /v1/assets/{publisher}/{kind}/{slug}`                                     | Retrieve asset summary and current public version.                                |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions`                            | List available immutable versions.                                                |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}`                  | Retrieve a pinned version manifest, dependencies, targets and provenance summary. |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}/documentation`    | Retrieve structured documentation.                                                |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}/preview`          | Retrieve the preview descriptor or safe preview session reference.                |
| `GET /v1/assets/{publisher}/{kind}/{slug}/versions/{version}/artifacts/{path}` | Retrieve a declared immutable artifact file.                                      |
| `GET /v1/libraries`                                                            | Search/list public libraries.                                                     |
| `GET /v1/libraries/{publisher}/{library}`                                      | Retrieve library metadata and explicitly grouped asset versions.                  |
| `GET /v1/publishers/{publisher}`                                               | Retrieve a public publisher profile and public assets.                            |
| `GET /v1/collections/{publisher}/{collection}`                                 | Retrieve a public curated collection.                                             |

Public responses must not reveal private asset names, manifests, existence, repository URLs or content to unauthorized users.

## 5. Authenticated organization operations

Mutating or private operations use an authenticated user session and server-side Simplify organization authorization. The API must never trust a client-provided organization ID without validating membership and permissions.

The contract must support:

- Listing organizations accessible to the current user.
- Reading organization members and roles.
- Connecting, inspecting and disconnecting the organization's GitHub account integration.
- Discovering repositories available through the connected account and GitHub App installation.
- Resolving a selected repository ref to an immutable commit SHA.
- Previewing the declared assets/manifests available at that commit.
- Creating and validating drafts from an explicit repository/commit/manifest selection.
- Viewing private assets and private versions.
- Authorizing stable publication and recording immutable release provenance.
- Managing release visibility, deprecation and compromised status.

Do not expose a repository-link/unlink API as the primary organization GitHub integration model. Repository selections belong to validation/publication requests and their provenance records.

GitHub OAuth identity, organization GitHub account connection, GitHub App installation and Simplify organization membership are distinct authorization inputs. The API validates each independently.

## 6. Publication and source provenance

For the MVP, GitHub is the canonical source for source code, manifests and history. Publication requests resolve a repository discovered through the organization's connected GitHub account, an explicit manifest declaration and an exact commit SHA.

The API's publishing pipeline:

1. Verifies organization permission and the organization's GitHub account connection.
2. Verifies GitHub App installation access to the selected repository.
3. Resolves the requested branch/tag/release reference to one immutable commit SHA.
4. Reads the declared library manifest at that commit.
5. Reads only explicitly listed asset manifests.
6. Reads only files declared by validated manifests.
7. Validates common asset metadata, type extensions, dependencies, targets, configuration, documentation and preview descriptors.
8. Builds or stores immutable distribution artifacts and computes integrity metadata.
9. Records organization, GitHub account connection, repository ID, manifest path, commit SHA, optional release marker, publisher, validation results and publication actor.
10. Exposes a stable version only after all required gates pass.

Ordinary pushes do not synchronize development state or publish assets. A configured GitHub Release/tag event may request publication only under an explicit organization policy and the same authorization and validation pipeline.

The API does not accept arbitrary unlinked local file uploads as a second production source of truth during the MVP. A CLI action may initiate publication, but the published content must resolve to the connected GitHub account's authorized repository and immutable commit.

## 7. Private access, caching and integrity

- Public asset metadata and artifacts may use shared caches with immutable version keys.
- Private asset responses must use authorization-aware cache policies and must never be stored in a shared public cache entry.
- Private visibility is enforced on every metadata, documentation, preview and artifact request.
- Immutable artifact responses include content type, length and integrity metadata.
- Use ETags or equivalent validators for mutable discovery resources.
- Published versions use immutable cache keys.
- Rate limits and content-size limits apply to both anonymous and authenticated operations.
- No response may reveal local filesystem paths, private credentials or internal exception traces.

### Implemented private publication history

The current API also provides organization-authorized version history:

`GET /v1/organizations/{organizationId}/publications?assetId={assetId}&limit={limit}&cursor={cursor}`

The endpoint requires `private_assets.read`, returns metadata-only version summaries,
and uses keyset pagination ordered by publication timestamp and publication ID.
The default page size is 20 and the maximum is 50. Its opaque base64url cursor
contains the last row's timestamp and ID; the server validates the cursor before
querying. The query is scoped to one organization and asset, and responses use
`Cache-Control: private, no-store` and `Vary: Authorization`.

### Implemented private version retrieval

The current API provides an organization-scoped exact-version read:

`GET /v1/organizations/{organizationId}/publications/{assetId}/{version}`

It requires a verified bearer token and the organization's `private_assets.read`
permission. Encode slashes in the asset ID as part of the single path segment
(for example, `components%2Fbutton`). The route reads the immutable PostgreSQL
artifact and returns the manifest, provenance, integrity metadata and ordered
UTF-8 source files. It does not contact GitHub or fall back to a live repository
read.

Missing versions return `404 publication_not_found`. Responses use
`Cache-Control: private, no-store` and `Vary: Authorization`. This route is
private-only: no anonymous read is enabled because publication visibility and
its transition policy have not yet been implemented. It is not a substitute
for the publisher-qualified public resource paths listed above.

## 8. Error contract

Errors use a stable envelope with a machine-readable code, a safe human-readable message and optional structured field issues.

Expected classes include: `not_found`, `unauthorized`, `forbidden`, `invalid_request`, `manifest_invalid`, `dependency_conflict`, `incompatible_target`, `preview_failed`, `source_unavailable`, `publication_conflict`, `rate_limited` and `internal_error`.

Do not leak whether a private asset exists to callers without access. Do not return raw GitHub token errors, absolute server paths or secret environment values.

## 9. Compatibility and OpenAPI

Publish a machine-readable OpenAPI document for the versioned API. Every endpoint must define request/response schemas, authorization requirements, pagination, cache semantics, error codes and immutability behavior.

The website and CLI clients must share these generated or canonical contract types. Schema changes require compatibility tests and deliberate versioning. GitHub SDK types must not leak into API response schemas or core asset contracts.
