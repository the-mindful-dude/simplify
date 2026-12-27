# GitHub-First Source and Publishing Workflow

Status: MVP architecture contract. Related implementation: [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#19](https://github.com/the-mindful-dude/simplify/issues/19), [#15](https://github.com/the-mindful-dude/simplify/issues/15).

## 1. Purpose

GitHub is the canonical source of truth for MVP source code, manifests and repository history. Simplify manages asset identity, organization ownership, validation, discovery, preview, publication records, immutable distribution and installation.

The GitHub integration is connected at the Simplify organization level. Repositories are not permanently linked as the organization's primary GitHub connection; they are selected as source targets for explicit validation and publication operations. A publication records its own repository and exact commit provenance.

## 2. Organization-level GitHub connection

Each Simplify organization may connect one GitHub account identity as its GitHub integration. The connection represents the GitHub account context used to discover repositories and authorize operations on behalf of that Simplify organization.

The GitHub account connection is distinct from:

- A user's GitHub OAuth identity used for sign-in.
- Simplify organization membership and role permissions.
- A GitHub App installation, which grants technical access to repositories within its installation scope.
- A repository selected for an individual publication.

The connection record must include stable GitHub account identity, account type (user or organization), installation identity where applicable, granted permissions, connection status, linked-by actor, timestamps and revocation state. GitHub account access never grants Simplify organization membership or permissions.

One GitHub account connection belongs to one Simplify organization integration record. If the product later supports multiple connected GitHub accounts per Simplify organization, model that as an explicit collection rather than silently overloading this contract.

## 3. Repository selection and source declarations

Repositories are discovered through the organization's connected GitHub account and authorized GitHub App installation. A repository is selected when an organization member initiates validation or publication. Selecting a repository for one operation does not create a permanent organization-to-repository ownership link.

A selected repository must declare the library and asset manifests it offers through an explicit root library manifest or explicit manifest-path configuration. Simplify must not recursively scan repository contents for arbitrary manifests, infer installable assets from directory names or discover assets by walking a server filesystem.

For a selected repository commit, ingestion:

1. Reads the declared root manifest through GitHub.
2. Validates the manifest.
3. Reads only the asset manifest paths explicitly listed.
4. Validates each asset manifest.
5. Reads only file paths declared by those manifests, including implementation, documentation and preview content.
6. Validates file presence, path safety, size and integrity.
7. Records the result against the selected repository identity and exact commit SHA.

The source repository may contain unrelated application files, build outputs, local tooling or other projects. Their presence does not make them registry assets.

## 4. Explicit publishing and release workflow

Publishing is an explicit organization-authorized operation initiated through Studio, the CLI, or a configured GitHub Actions workflow. Ordinary repository pushes do not automatically synchronize organization assets or mutate development state.

A publication request identifies:

- The Simplify organization and publisher namespace.
- The selected GitHub repository by stable repository ID.
- The exact commit SHA to validate and publish.
- The declared library/asset manifest path or paths.
- The requested asset/library version and visibility.
- The actor and authorization context.
- An optional tag, GitHub Release or CI run as release evidence.

The pipeline must resolve every source read against the exact commit SHA, even when the request begins from a branch, tag or release reference. Mutable refs are resolved once; the resulting SHA is persisted and used for every subsequent read.

Publishing must:

- Verify current Simplify organization permission and connected GitHub account authorization.
- Verify the GitHub App installation can access the selected repository.
- Fetch only explicitly declared manifests and files.
- Validate schemas, dependencies, compatibility, documentation and preview declarations.
- Record actionable validation failures and safely retry transient provider errors.
- Build or store immutable artifacts and compute content integrity metadata.
- Create an immutable publication record with repository ID, owner/name snapshot, commit SHA, manifest paths, release reference, actor and timestamps.
- Reject an attempt to replace an existing immutable version; corrections require a new version.

A GitHub Release or tag may initiate the same pipeline only when the organization has explicitly configured that repository/ref as a publication source and the event can be mapped to an authorized publication policy. The event itself does not bypass organization authorization or validation.

## 5. Source of truth and derived registry data

For the MVP:

- GitHub source files and history are authoritative.
- The exact source commit is the immutable source input for a validation or publication operation.
- Simplify's catalog, search index, validation records, preview artifacts and distribution artifacts are derived data.
- Derived data retains organization ID, GitHub account connection ID, repository ID, manifest paths, source commit SHA and content integrity.
- A published version remains retrievable even if its repository is later renamed, transferred, deleted, disconnected or made inaccessible, subject to legal and security policies.

Simplify must not serve the current state of a repository as if it were an older published version.

## 6. Version mapping

| GitHub object or action                       | Simplify behavior                                                                                                           |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Organization GitHub account connection        | Establishes account context for repository discovery and authorization; does not bind every repository to the organization. |
| Repository selection                          | Selects a source target for a specific validation or publication operation.                                                 |
| Branch, tag or release reference              | Input reference resolved to an immutable commit SHA.                                                                        |
| Commit SHA                                    | Identifies the exact source state used by validation or publication.                                                        |
| Explicit publish request                      | Runs the authorized validation and immutable publication pipeline.                                                          |
| Configured GitHub Release event               | May initiate publication only under an explicit organization publication configuration.                                     |
| Ordinary push                                 | No automatic registry synchronization or publication.                                                                       |
| Pull request                                  | Optional validation only when explicitly configured; never stable publication by default.                                   |
| Repository rename/transfer                    | Updates account/repository discovery metadata; historical publication provenance remains unchanged.                         |
| Account disconnect or installation revocation | Blocks future discovery and publication; does not invalidate existing immutable releases.                                   |

## 7. GitHub Actions

GitHub Actions may be used as a primary automation environment, but it must invoke the same authorized publication contract as Studio and CLI.

Required workflow capabilities include pull-request validation when configured, explicit versioned publication, and manual retry/dispatch. Workflows must use least-privilege permissions, never expose publication credentials to untrusted forked pull requests, and pin publication to the resolved commit SHA. A repository workflow cannot create an organization connection or bypass Simplify authorization.

## 8. GitHub App and webhooks

The GitHub App is responsible for account installation authorization, repository discovery, repository metadata, installation tokens and relevant webhooks.

Webhook processing must verify signatures, validate installation and repository identity, resolve the organization account connection, process deliveries idempotently, handle retries and out-of-order events, bound payload sizes and processing time, and avoid logging credentials or private payload content.

Webhooks may update connection health, repository metadata and explicitly configured release triggers. Ordinary push webhooks must not trigger asset synchronization by default.

GitHub OAuth sign-in and GitHub App installation authorization are distinct. Reusing an application registration does not merge those responsibilities.

## 9. CLI and authoring

The CLI provides local project authoring, manifest validation, library building, installation and authorized publishing. It reads source files from the developer's project when explicitly building or validating that project; this is not production registry discovery.

A developer may select an existing GitHub repository and commit as the source for a publish operation. The CLI must not create a permanent organization/repository link as a side effect of publishing. No special repository type is required.

## 10. Future providers

The MVP uses GitHub as its source adapter. The core asset contract must not require GitHub-specific fields or SDK types. Future providers may implement the same source interface without changing asset identity, recipe composition, registry queries or CLI installation semantics.
