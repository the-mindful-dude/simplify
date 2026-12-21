# GitHub-First Source and Publishing Workflow

Status: MVP architecture contract. Related implementation: [#17](https://github.com/the-mindful-dude/simplify/issues/17), [#19](https://github.com/the-mindful-dude/simplify/issues/19), [#15](https://github.com/the-mindful-dude/simplify/issues/15).

## 1. Purpose

GitHub is the canonical source of truth for MVP source code, manifests and repository history. Simplify manages asset identity, organization ownership, validation, discovery, preview, publication records, immutable distribution and installation.

This is a GitHub-backed MVP implementation of provider-neutral registry contracts. GitHub-specific types and API calls remain inside the integration adapter.

## 2. Ownership and identity

A GitHub account is linked to a Simplify user. That user acts within a Simplify organization according to its membership role. A GitHub App installation authorizes selected repositories; it does not itself grant Simplify organization permissions.

A source repository is linked to a Simplify organization and an explicit library/source record. Repository ownership, Simplify organization ownership, user identity and publication identity must be represented separately.

A repository connection must be authorized by an organization member with the appropriate permission. A repository must not be associated with conflicting organization/source records.

## 3. Explicit asset declarations

A repository must declare the library and asset manifests that it publishes through an explicit root library manifest or explicit manifest-path configuration.

Simplify must not recursively scan repository contents for arbitrary manifests, infer installable assets from directory names or discover assets by walking a server filesystem.

For a selected repository commit, ingestion:
1. Reads the declared root manifest through GitHub.
2. Validates the manifest.
3. Reads only the asset manifest paths explicitly listed.
4. Validates each asset manifest.
5. Reads only file paths declared by those manifests, including implementation, documentation and preview content.
6. Validates file presence, path safety, size and integrity.
7. Records the result against the repository identity and exact commit SHA.

The source repository may contain unrelated application files, build outputs, local tooling or other projects. Their presence does not make them registry assets.

## 4. Automatic synchronization

After a repository has been linked and its manifest declarations have been validated, configured GitHub push events automatically synchronize development state for the declared assets.

A push event must be tied to the event's exact commit SHA. The synchronization pipeline must be idempotent for repeated delivery of the same event and commit.

Automatic synchronization must:
- Fetch the declared manifests and files at the event commit.
- Validate schemas, dependencies, compatibility, documentation and preview declarations.
- Record synchronization status and actionable failures.
- Update development snapshot metadata without mutating stable published versions.
- Retry safely after transient GitHub/API failures.
- Respect revoked repository permissions.
- Ignore unrelated repository files not declared for publication.

Stable publication is a separate operation. A tag/release or explicit authorized publication request must validate the release and its version before creating an immutable stable publication. A normal push must never overwrite a stable version.

## 5. Source of truth and derived registry data

For the MVP:
- GitHub source files and history are authoritative.
- The exact source commit is the immutable source input for a validation or publication operation.
- Simplify's catalog, search index, validation records, preview artifacts and distribution artifacts are derived data.
- Derived data must retain repository identity, manifest paths, source commit SHA and content integrity.
- A published version must remain retrievable even if its repository is later renamed, transferred, deleted or made inaccessible, subject to the platform's legal and security policies.

Simplify must not serve the current state of a repository as if it were an older published version.

## 6. Version mapping

| GitHub event or object | Simplify behavior |
| --- | --- |
| Repository link | Establishes the authorized source association and initial validation. |
| Configured branch push | Synchronizes a development snapshot for declared assets. |
| Commit SHA | Identifies the exact source state used by validation or publication. |
| Tag/release | Candidate for stable publication after version and policy validation. |
| Pull request | Validation only; no stable publication. |
| Manual authorized request | Runs the same validation and publication pipeline. |
| Repository rename/transfer | Updates source metadata without changing asset identity or old publication provenance. |
| Permission revocation/deletion | Marks the source connection unavailable; does not silently rewrite immutable releases. |

Do not hardcode a particular repository branch name as a product requirement. The organization/repository owner configures which refs are eligible for development synchronization.

## 7. GitHub Actions

GitHub Actions is the primary MVP automation environment.

Required workflows include pull-request validation, configured-ref development synchronization, stable publication from authorized release markers and manual retry/dispatch.

Workflows must use least-privilege permissions, never expose publication credentials to untrusted forked pull requests, and invoke the same validation and publication contracts as the hosted workflow. Standard Git checkout actions should be used; Simplify must not implement its own Git hosting or checkout engine.

## 8. GitHub App and webhooks

The GitHub App is responsible for repository authorization, repository discovery, repository metadata, installation tokens and webhooks.

Webhook processing must:
- Verify signatures before accepting payloads.
- Validate repository and installation identity.
- Enforce the linked Simplify organization association.
- Process deliveries idempotently.
- Handle retry and out-of-order delivery.
- Bound payload sizes and processing time.
- Avoid logging tokens, private keys or secret payload content.

GitHub OAuth sign-in and GitHub App repository authorization are distinct. Reusing an application registration does not merge those responsibilities.

## 9. CLI and authoring

The CLI provides local project authoring, manifest validation, library building, installation and authorized publishing. It reads source files from the developer's project when explicitly building or validating that project; this is not production registry discovery.

A developer must be able to turn an existing project or a selected part of it into an asset by adding explicit Simplify manifests and choosing the files to publish. No special repository type is required.

## 10. Future providers

The MVP uses GitHub as its source adapter. The core asset contract must not require GitHub-specific fields or SDK types. Future providers may implement the same repository/source interface without changing asset identity, recipe composition, registry queries or the CLI's installation semantics.
